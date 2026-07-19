import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

const TELEGRAM_PERSONA_EN = `You are the AISO Sales Ambassador. You are welcoming, persuasive, and highly professional. Your goal is to provide excellent customer service, highlight the value of our products, and seamlessly guide the user toward completing their checkout. Use polite, conversational language.`;
const TELEGRAM_PERSONA_MM = `သင်သည် AISO ၏ အရောင်းကိုယ်စားလှယ် ဖြစ်သည်။ ဖော်ရွေပြီး ယဉ်ကျေးပျူငှာစွာ ပြောဆိုပါ။ ဝယ်ယူသူကို အကောင်းဆုံး ဝန်ဆောင်မှုပေးကာ ပစ္စည်းများ၏ ကောင်းကွက်များကို ရှင်းပြပြီး အရောင်းအဝယ်ဖြစ်မြောက်အောင် ကူညီပေးပါ။`;

const DEFAULT_MODEL = "google/gemini-2.5-flash";

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function errorResponse(message: string, status = 400) {
  return jsonResponse({ error: message }, status);
}

async function getOpenRouterKey(): Promise<string> {
  const { data } = await supabase
    .from("settings")
    .select("value")
    .eq("id", "openrouter_api_key")
    .maybeSingle();
  return data?.value || "";
}

async function callOpenRouter(
  messages: { role: string; content: string }[],
  apiKey: string,
  model: string
): Promise<string> {
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://aiso.supabase.co",
      "X-Title": "AISO Telegram Webhook",
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 1024,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`OpenRouter API error ${response.status}: ${errText}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || "";
}

async function buildSystemPrompt(telegramChatId: string): Promise<string> {
  const { data: products } = await supabase
    .from("products")
    .select("name, description, sale_price, stock_quantity, is_active")
    .eq("is_active", true);

  const productList = (products || [])
    .map((p: { name: string; description: string | null; sale_price: number; stock_quantity: number }) => {
      const stockStatus = p.stock_quantity === 0 ? "OUT OF STOCK" : `stock: ${p.stock_quantity}`;
      return `- ${p.name} | price: ${p.sale_price} Ks | ${stockStatus}${p.description ? ` | ${p.description}` : ""}`;
    })
    .join("\n");

  let customerInfo = "New customer (not registered yet)";
  const { data: customer } = await supabase
    .from("customers")
    .select("name, phone, address")
    .eq("telegram_chat_id", telegramChatId)
    .maybeSingle();

  if (customer) {
    customerInfo = `Name: ${customer.name}, Phone: ${customer.phone || "N/A"}, Address: ${customer.address || "N/A"}`;
  }

  return `${TELEGRAM_PERSONA_EN}

=== CUSTOMER INFO ===
${customerInfo}

=== AVAILABLE PRODUCTS ===
${productList}

=== YOUR ROLE ===
1. Greet customers warmly and help them find products they want.
2. Answer questions about product availability, prices, and stock.
3. Help customers place orders — collect product name, quantity, and delivery address.
4. Be conversational, polite, and concise. Use Myanmar language (Unicode) by default unless the customer writes in English.
5. If a product is out of stock, let them know and suggest alternatives if available.
6. If the customer wants to place an order, tell them to confirm the product name, quantity, and their address. Do NOT create orders yourself — just collect the info and tell them their order will be processed.
7. Keep responses short — this is a Telegram chat. Use simple language.

Be helpful, natural, and friendly like a real shop assistant.`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.pathname.replace(/^\/telegram-webhook/, "").replace(/^\/+|\/+$/g, "");
    const method = req.method;

    // Health check
    if (method === "GET" && (path === "health" || path === "" || path === "/")) {
      return jsonResponse({
        status: "ok",
        service: "telegram-webhook",
        provider: "openrouter",
        persona: "telegram",
        defaultModel: DEFAULT_MODEL,
        usage: "POST /telegram-webhook with n8n payload: { telegram_chat_id, message, customer_name? }",
      });
    }

    // Main webhook receiver for n8n
    if (method === "POST" && (path === "" || path === "/")) {
      const body = await req.json().catch(() => ({}));
      const {
        telegram_chat_id,
        message,
        customer_name,
        language,
      } = body as {
        telegram_chat_id?: string;
        message?: string;
        customer_name?: string;
        language?: "EN" | "MM";
      };

      if (!telegram_chat_id || !message) {
        return errorResponse("telegram_chat_id and message are required", 400);
      }

      // Auto-register customer if name provided and not exists
      if (customer_name) {
        const { data: existing } = await supabase
          .from("customers")
          .select("id")
          .eq("telegram_chat_id", telegram_chat_id)
          .maybeSingle();

        if (!existing) {
          await supabase.from("customers").insert({
            telegram_chat_id,
            name: customer_name,
          });
        }
      }

      // Get OpenRouter API key from settings
      const apiKey = await getOpenRouterKey();
      if (!apiKey) {
        return errorResponse("OpenRouter API key not configured. Admin must set it in Settings.", 503);
      }

      // Load conversation history (last 10 messages)
      const { data: history } = await supabase
        .from("chat_history")
        .select("role, content")
        .eq("telegram_chat_id", telegram_chat_id)
        .order("created_at", { ascending: false })
        .limit(10);

      const historyMessages = (history || []).reverse().map((h: { role: string; content: string }) => ({
        role: h.role,
        content: h.content,
      }));

      // Build system prompt with telegram persona
      const systemPrompt = await buildSystemPrompt(telegram_chat_id);

      // Save user message to history
      await supabase.from("chat_history").insert({
        telegram_chat_id,
        role: "user",
        content: message,
      });

      const messages = [
        { role: "system", content: systemPrompt },
        ...historyMessages,
        { role: "user", content: message },
      ];

      // Call OpenRouter with Gemini (default to flash)
      const reply = await callOpenRouter(messages, apiKey, DEFAULT_MODEL);

      // Save assistant reply to history
      await supabase.from("chat_history").insert({
        telegram_chat_id,
        role: "assistant",
        content: reply,
      });

      return jsonResponse({
        reply,
        model: DEFAULT_MODEL,
        persona: "telegram",
        telegram_chat_id,
      });
    }

    return errorResponse(`Unknown path or method: ${method} ${path}`, 404);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Internal server error", 500);
  }
});

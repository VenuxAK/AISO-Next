import OpenAI from "openai";
import type { Product, Order, OrderItem } from "@/types/database";
import { useAppStore } from "@/store/useAppStore";
import { getSystemPrompt } from "@/lib/prompts";

export const OPENROUTER_MODELS = [
  { id: "google/gemini-2.5-pro", label: "Gemini 2.5 Pro" },
  { id: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash" },
  { id: "google/gemini-2.5-flash-lite", label: "Gemini 2.5 Flash Lite" },
] as const;

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export type AgentActionType =
  | "add_product"
  | "update_product"
  | "delete_product"
  | "restock_product"
  | "query_response";

export interface AgentAction {
  type: AgentActionType;
  payload?: Record<string, unknown>;
  message: string;
}

function createOpenRouterClient(apiKey: string): OpenAI {
  return new OpenAI({
    apiKey,
    baseURL: "https://openrouter.ai/api/v1",
    defaultHeaders: {
      "HTTP-Referer": window.location.origin,
      "X-Title": "KATCHY VERSE Admin",
    },
    dangerouslyAllowBrowser: true,
  });
}

export async function callOpenRouter(
  messages: ChatMessage[],
  apiKey: string,
  model: string,
): Promise<string> {
  const client = createOpenRouterClient(apiKey);
  const completion = await client.chat.completions.create({
    model,
    messages,
    temperature: 0.7,
    max_tokens: 2048,
  });
  return completion.choices?.[0]?.message?.content || "";
}

function buildAdminContextPrompt(
  locale: "en" | "mm",
  products: Product[],
  orders: Order[],
  orderItems: OrderItem[],
): string {
  const personaLang = locale === "mm" ? "MM" : "EN";
  const persona = getSystemPrompt("admin", personaLang);

  const productList = products
    .map(
      (p) =>
        `- id:${p.id} | name:"${p.name}" | stock=${p.stock_quantity} | sale_price=${p.sale_price} | cost_price=${p.cost_price} | low_stock_threshold=${p.low_stock_threshold} | is_active=${p.is_active}`,
    )
    .join("\n");

  const orderList = orders
    .map(
      (o) =>
        `- id:${o.id} | customer=${o.customer_id} | total=${o.total_amount} | status=${o.status} | date=${o.created_at}`,
    )
    .join("\n");

  const orderItemList = orderItems
    .map(
      (i) =>
        `- order=${i.order_id} | product=${i.product_id} | qty=${i.quantity} | unit_price=${i.unit_price} | unit_cost=${i.unit_cost}`,
    )
    .join("\n");

  const langInstruction =
    locale === "mm"
      ? "Respond in Myanmar (Unicode format). Use professional business Myanmar."
      : "Respond in English.";

  return `${persona}

${langInstruction}

You are an intelligent and fully autonomous operations assistant for a Telegram-based online shop, powered by Google Gemini via OpenRouter.

=== CURRENT DATABASE STATE ===

PRODUCTS (${products.length}):
${productList}

ORDERS (${orders.length}):
${orderList}

ORDER_ITEMS (${orderItems.length}):
${orderItemList}

=== YOUR CAPABILITIES ===

You can answer any question freely. In addition, when the user wants to modify inventory, you MUST emit a JSON action block so the system can execute it. Use this EXACT format (triple backticks with json tag):

ADD a new product:
\`\`\`json
{"action":"add_product","name":"Product Name","sale_price":65000,"cost_price":40000,"stock_quantity":10,"low_stock_threshold":5}
\`\`\`

UPDATE an existing product (match by product_name; can update any combination of fields):
\`\`\`json
{"action":"update_product","product_name":"Nike Air Max","updates":{"sale_price":70000,"stock_quantity":20}}
\`\`\`

DELETE a product:
\`\`\`json
{"action":"delete_product","product_name":"Old Product"}
\`\`\`

RESTOCK a product (recalculates Weighted Average Cost automatically):
\`\`\`json
{"action":"restock_product","product_name":"Nike Air Max","quantity":50,"new_cost_per_unit":42000}
\`\`\`

=== RULES ===

1. For general questions, advice, or queries — respond naturally and conversationally WITHOUT any JSON block. You are a full agent, not just an inventory bot.
2. ONLY emit a JSON action block when the user explicitly asks to add, update, delete, or restock a product.
3. When emitting an action, ALWAYS include a short confirmation message AFTER the JSON block explaining what you did.
4. Use the EXACT product name from the inventory when updating/deleting/restocking.
5. For new products, default stock_quantity=0 and low_stock_threshold=5 if not specified.
6. You can discuss anything — sales trends, profit margins, restock recommendations, business strategy, customer behavior, marketing tips, etc. Be a real agent.
7. If the user asks something you don't have data for, be honest and suggest what you CAN help with.
8. Keep responses concise but informative. Use bullet points for lists.`;
}

function parseActionJson(text: string): {
  parsed: Record<string, unknown> | null;
  cleanText: string;
} {
  const jsonMatch = text.match(/```json\s*([\s\S]*?)```/);
  if (!jsonMatch) return { parsed: null, cleanText: text };

  try {
    const parsed = JSON.parse(jsonMatch[1]);
    const cleanText = text.replace(/```json[\s\S]*?```/g, "").trim();
    return { parsed, cleanText };
  } catch {
    return { parsed: null, cleanText: text };
  }
}

function fuzzyFindProduct(
  products: Product[],
  query: string,
): Product | undefined {
  const q = query.toLowerCase().trim();
  let match = products.find((p) => p.name.toLowerCase() === q);
  if (match) return match;
  match = products.find(
    (p) => p.name.toLowerCase().includes(q) || q.includes(p.name.toLowerCase()),
  );
  if (match) return match;
  const queryWords = q.split(/\s+/).filter((w) => w.length > 2);
  match = products.find((p) => {
    const nameWords = p.name.toLowerCase().split(/\s+/);
    return queryWords.some((qw) =>
      nameWords.some((nw) => nw.includes(qw) || qw.includes(nw)),
    );
  });
  return match;
}

function formatProductList(products: Product[], locale: "en" | "mm"): string {
  return products
    .map((p) => {
      const status =
        p.stock_quantity === 0
          ? locale === "mm"
            ? "ပြတ်တောက်"
            : "OUT"
          : p.stock_quantity <= p.low_stock_threshold
            ? locale === "mm"
              ? "နည်း"
              : "LOW"
            : locale === "mm"
              ? "ရှိ"
              : "OK";
      return `- ${p.name} | stock: ${p.stock_quantity} | sale: ${p.sale_price.toLocaleString()} | cost: ${p.cost_price.toLocaleString()} | ${status}`;
    })
    .join("\n");
}

// Mock agent — used only when no API key is provided
export function mockAgentResponse(
  userMessage: string,
  products: Product[],
  locale: "en" | "mm",
): AgentAction {
  const msg = userMessage.toLowerCase().trim();
  const state = useAppStore.getState();

  const deleteMatch = msg.match(
    /(?:delete|remove|drop)\s+(?:product\s+)?(?:called\s+|named\s+)?["']?(.+?)["']?(?:\s+from\s+inventory|\s+from\s+stock|\.$|$)/i,
  );
  if (deleteMatch) {
    const productName = deleteMatch[1].trim();
    const target = fuzzyFindProduct(products, productName);
    if (target) {
      return {
        type: "delete_product",
        payload: { id: target.id, product_name: target.name },
        message:
          locale === "mm"
            ? `"${target.name}" ကုန်ပစ္စည်းကို ဖျက်ပြီးပါပြီ။`
            : `Deleted product "${target.name}".`,
      };
    }
    return {
      type: "query_response",
      message:
        locale === "mm"
          ? `"${productName}" ဆိုတဲ့ ကုန်ပစ္စည်း မတွေ့ပါ။`
          : `Could not find a product named "${productName}".`,
    };
  }

  const addMatch = msg.match(
    /(?:add|create|new)\s+(?:a\s+)?(?:new\s+)?(?:product\s+|item\s+)?(?:called|named)?\s*["']?(.+?)["']?\s+(?:with\s+)?(?:sale\s*price\s*[:]?\s*(\d+)\s*?,?\s*(?:and\s+)?(?:cost\s*[:]?\s*(\d+))?|price\s*[:]?\s*(\d+)\s*?,?\s*(?:and\s+)?(?:cost\s*[:]?\s*(\d+))?)/i,
  );
  if (addMatch) {
    const name = addMatch[1].trim();
    const salePrice = Number(addMatch[2] || addMatch[4] || 0);
    const costPrice = Number(addMatch[3] || addMatch[5] || 0);
    const stockMatch = msg.match(/stock\s*(?:of\s*)?[:=]?\s*(\d+)/i);
    const stockQuantity = stockMatch ? Number(stockMatch[1]) : 0;
    return {
      type: "add_product",
      payload: {
        name,
        sale_price: salePrice,
        cost_price: costPrice,
        stock_quantity: stockQuantity,
      },
      message:
        locale === "mm"
          ? `${name} ကုန်ပစ္စည်းအသစ် ထည့်ပြီးပါပြီ။`
          : `Added new product "${name}".`,
    };
  }

  const updatePriceMatch = msg.match(
    /(?:update|change|set)\s+(?:the\s+)?(?:sale\s*)?price\s+of\s+["']?(.+?)["']?\s+to\s+(\d+)/i,
  );
  if (updatePriceMatch) {
    const target = fuzzyFindProduct(products, updatePriceMatch[1].trim());
    if (target) {
      return {
        type: "update_product",
        payload: {
          id: target.id,
          product_name: target.name,
          updates: { sale_price: Number(updatePriceMatch[2]) },
        },
        message:
          locale === "mm"
            ? `${target.name} ရောင်းဈေး ပြင်ပြီးပါပြီ။`
            : `Updated "${target.name}" sale price.`,
      };
    }
  }

  const restockMatch = msg.match(
    /(?:restock|replenish|refill)\s+["']?(.+?)["']?\s*(?:with\s+(\d+))?/i,
  );
  if (restockMatch) {
    const target = fuzzyFindProduct(products, restockMatch[1].trim());
    if (target) {
      const qty = restockMatch[2] ? Number(restockMatch[2]) : 50;
      return {
        type: "restock_product",
        payload: {
          id: target.id,
          product_name: target.name,
          quantity: qty,
          new_cost_per_unit: target.cost_price,
        },
        message:
          locale === "mm"
            ? `${target.name} ဖြည့်ပြီးပါပြီ။`
            : `Restocked "${target.name}" with ${qty} units.`,
      };
    }
  }

  if (msg.includes("out of stock") || msg.includes("ပြတ်တောက်")) {
    const outOfStock = products.filter((p) => p.stock_quantity === 0);
    const list =
      outOfStock.map((p) => `- ${p.name}`).join("\n") ||
      (locale === "mm" ? "မရှိပါ" : "None");
    return {
      type: "query_response",
      message:
        locale === "mm" ? `ပြတ်တောက်:\n${list}` : `Out of stock:\n${list}`,
    };
  }

  if (
    msg.includes("low stock") ||
    msg.includes("low on stock") ||
    msg.includes("running low") ||
    msg.includes("stock နည်း")
  ) {
    const lowStock = products.filter(
      (p) => p.stock_quantity > 0 && p.stock_quantity <= p.low_stock_threshold,
    );
    const list =
      lowStock.map((p) => `- ${p.name} (${p.stock_quantity})`).join("\n") ||
      (locale === "mm" ? "မရှိပါ" : "None");
    return {
      type: "query_response",
      message: locale === "mm" ? `Stock နည်း:\n${list}` : `Low stock:\n${list}`,
    };
  }

  if (
    msg.includes("list all") ||
    msg.includes("show all") ||
    msg.includes("all products") ||
    msg.includes("ကုန်ပစ္စည်းအားလုံး")
  ) {
    return {
      type: "query_response",
      message:
        locale === "mm"
          ? `ကုန်ပစ္စည်းများ:\n${formatProductList(products, locale)}`
          : `Products:\n${formatProductList(products, locale)}`,
    };
  }

  if (msg.includes("profit") || msg.includes("အမြတ်")) {
    const totalProfit = state.orderItems.reduce((sum, item) => {
      const order = state.orders.find((o) => o.id === item.order_id);
      if (order?.status === "delivered")
        return sum + (item.unit_price - item.unit_cost) * item.quantity;
      return sum;
    }, 0);
    return {
      type: "query_response",
      message:
        locale === "mm"
          ? `စုစုပေါင်း အမြတ်: ${totalProfit.toLocaleString()} ကျပ်`
          : `Total profit: ${totalProfit.toLocaleString()} Ks`,
    };
  }

  if (msg.includes("revenue") || msg.includes("ဝင်ငွေ")) {
    const totalRevenue = state.orders
      .filter((o) => o.status === "delivered")
      .reduce((s, o) => s + o.total_amount, 0);
    return {
      type: "query_response",
      message:
        locale === "mm"
          ? `ဝင်ငွေ: ${totalRevenue.toLocaleString()} ကျပ်`
          : `Revenue: ${totalRevenue.toLocaleString()} Ks`,
    };
  }

  if (msg.includes("hello") || msg.includes("hi") || msg.includes("မင်္ဂလာ")) {
    return {
      type: "query_response",
      message:
        locale === "mm"
          ? `မင်္ဂလာပါ! KATCHY VERSE AI ပါ။ ဘာကို ကူညီပေးရမလဲ?`
          : `Hello! I'm KATCHY VERSE AI. How can I help?`,
    };
  }

  const mentionedProduct = fuzzyFindProduct(products, userMessage);
  if (mentionedProduct) {
    return {
      type: "query_response",
      message:
        locale === "mm"
          ? `${mentionedProduct.name}: stock ${mentionedProduct.stock_quantity}, ရောင်း ${mentionedProduct.sale_price.toLocaleString()} ကျပ်`
          : `${mentionedProduct.name}: stock ${mentionedProduct.stock_quantity}, sale ${mentionedProduct.sale_price.toLocaleString()} Ks`,
    };
  }

  return {
    type: "query_response",
    message:
      locale === "mm"
        ? `Mock agent ပါ။ OpenRouter API key ထည့်ပြီးရင် ပိုပြီး အပြည့်အဝ ဖြေဆိုပေးနိုင်ပါမယ်။ ဥပမာ: "Show all products", "Add product X price 50000 cost 30000"`
        : `I'm the mock agent. Add your OpenRouter API key in Settings to unlock full AI capabilities. Try: "Show all products", "Add product X price 50000 cost 30000"`,
  };
}

export async function processAgentMessage(
  userMessage: string,
  apiKey: string,
  model: string,
  products: Product[],
  locale: "en" | "mm",
  history: { role: "user" | "assistant"; content: string }[] = [],
): Promise<AgentAction> {
  if (!apiKey) {
    return mockAgentResponse(userMessage, products, locale);
  }

  try {
    const state = useAppStore.getState();
    const systemPrompt = buildAdminContextPrompt(
      locale,
      products,
      state.orders,
      state.orderItems,
    );

    const messages: ChatMessage[] = [{ role: "system", content: systemPrompt }];

    const recentHistory = history.slice(-10);
    for (const h of recentHistory) {
      messages.push({ role: h.role, content: h.content });
    }

    messages.push({ role: "user", content: userMessage });

    const response = await callOpenRouter(messages, apiKey, model);
    const { parsed, cleanText } = parseActionJson(response);

    if (parsed) {
      const action = parsed.action as string;
      const message = cleanText || response;

      if (action === "add_product") {
        return { type: "add_product", payload: parsed, message };
      }
      if (action === "update_product") {
        const productName = parsed.product_name as string;
        const target = fuzzyFindProduct(products, productName);
        if (target) parsed.id = target.id;
        return { type: "update_product", payload: parsed, message };
      }
      if (action === "delete_product") {
        const productName = parsed.product_name as string;
        const target = fuzzyFindProduct(products, productName);
        if (target) {
          parsed.id = target.id;
          return { type: "delete_product", payload: parsed, message };
        }
        return {
          type: "query_response",
          message:
            locale === "mm"
              ? `"${productName}" မတွေ့ပါ။`
              : `Could not find "${productName}".`,
        };
      }
      if (action === "restock_product") {
        const productName = parsed.product_name as string;
        const target = fuzzyFindProduct(products, productName);
        if (target) {
          parsed.id = target.id;
          return { type: "restock_product", payload: parsed, message };
        }
      }
    }

    return { type: "query_response", message: response };
  } catch (error) {
    return {
      type: "query_response",
      message:
        locale === "mm"
          ? `OpenRouter API ချိတ်ဆက်မှု မအောင်မြင်ပါ: ${error instanceof Error ? error.message : "Unknown error"}`
          : `OpenRouter API connection failed: ${error instanceof Error ? error.message : "Unknown error"}`,
    };
  }
}

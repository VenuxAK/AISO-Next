import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function errorResponse(message: string, status = 400) {
  return jsonResponse({ error: message }, status);
}

async function parseBody(req: Request): Promise<Record<string, unknown>> {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.pathname.replace(/^\/customer-api/, "").replace(/^\/+|\/+$/g, "");
    const segments = path.split("/").filter(Boolean);
    const resource = segments[0] || "";
    const id = segments[1];
    const sub = segments[2];
    const method = req.method;

    // ============ PRODUCTS ============
    if (resource === "products") {
      if (method === "GET") {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .eq("is_active", true)
          .order("created_at", { ascending: true });
        if (error) return errorResponse(error.message, 500);
        return jsonResponse({ products: data });
      }
      return errorResponse("Method not allowed on products", 405);
    }

    // ============ CUSTOMERS ============
    if (resource === "customers") {
      if (method === "GET") {
        const telegramId = url.searchParams.get("telegram_chat_id");
        if (telegramId) {
          const { data, error } = await supabase
            .from("customers")
            .select("*")
            .eq("telegram_chat_id", telegramId)
            .maybeSingle();
          if (error) return errorResponse(error.message, 500);
          return jsonResponse({ customer: data });
        }
        const { data, error } = await supabase.from("customers").select("*").order("created_at", { ascending: false });
        if (error) return errorResponse(error.message, 500);
        return jsonResponse({ customers: data });
      }

      if (method === "POST") {
        const body = await parseBody(req);
        if (!body.telegram_chat_id || !body.name) {
          return errorResponse("telegram_chat_id and name are required", 400);
        }
        const { data, error } = await supabase
          .from("customers")
          .insert({
            telegram_chat_id: body.telegram_chat_id,
            name: body.name,
            phone: body.phone || null,
            address: body.address || null,
          })
          .select()
          .single();
        if (error) return errorResponse(error.message, 400);
        return jsonResponse({ customer: data }, 201);
      }

      if (method === "PUT" && id) {
        const body = await parseBody(req);
        const updates: Record<string, unknown> = {};
        if (body.name) updates.name = body.name;
        if (body.phone !== undefined) updates.phone = body.phone;
        if (body.address !== undefined) updates.address = body.address;
        if (body.telegram_chat_id) updates.telegram_chat_id = body.telegram_chat_id;

        const { data, error } = await supabase
          .from("customers")
          .update(updates)
          .eq("id", id)
          .select()
          .maybeSingle();
        if (error) return errorResponse(error.message, 400);
        if (!data) return errorResponse("Customer not found", 404);
        return jsonResponse({ customer: data });
      }
      return errorResponse("Method not allowed on customers", 405);
    }

    // ============ ORDERS ============
    if (resource === "orders") {
      if (method === "GET") {
        const telegramId = url.searchParams.get("telegram_chat_id");
        let query = supabase.from("orders").select("*, customer:customers(*), order_items:order_items(*, product:products(*)").order("created_at", { ascending: false });
        if (telegramId) {
          const { data: customer } = await supabase
            .from("customers")
            .select("id")
            .eq("telegram_chat_id", telegramId)
            .maybeSingle();
          if (!customer) return jsonResponse({ orders: [] });
          query = query.eq("customer_id", customer.id);
        }
        const { data, error } = await query;
        if (error) return errorResponse(error.message, 500);
        return jsonResponse({ orders: data });
      }

      if (method === "POST") {
        const body = await parseBody(req);
        if (!body.customer_id || !body.items || !Array.isArray(body.items) || body.items.length === 0) {
          return errorResponse("customer_id and items[] are required", 400);
        }

        // Validate products and compute totals
        let totalAmount = 0;
        const orderItems: { product_id: number; quantity: number; unit_price: number; unit_cost: number }[] = [];

        for (const item of body.items as { product_id?: number; quantity?: number }[]) {
          if (!item.product_id || !item.quantity || item.quantity < 1) {
            return errorResponse("Each item needs product_id and quantity>=1", 400);
          }
          const { data: product, error } = await supabase
            .from("products")
            .select("id, sale_price, cost_price, stock_quantity, name")
            .eq("id", item.product_id)
            .maybeSingle();
          if (error) return errorResponse(error.message, 500);
          if (!product) return errorResponse(`Product ${item.product_id} not found`, 404);
          if (product.stock_quantity < item.quantity) {
            return errorResponse(`Insufficient stock for ${product.name} (available: ${product.stock_quantity})`, 400);
          }
          totalAmount += product.sale_price * item.quantity;
          orderItems.push({
            product_id: product.id,
            quantity: item.quantity,
            unit_price: product.sale_price,
            unit_cost: product.cost_price,
          });
        }

        // Create order
        const { data: order, error: orderError } = await supabase
          .from("orders")
          .insert({
            customer_id: body.customer_id,
            total_amount: totalAmount,
            status: body.status || "pending",
          })
          .select()
          .single();
        if (orderError) return errorResponse(orderError.message, 400);

        // Insert order items
        const itemsWithOrderId = orderItems.map((i) => ({ ...i, order_id: order.id }));
        const { error: itemsError } = await supabase.from("order_items").insert(itemsWithOrderId);
        if (itemsError) return errorResponse(itemsError.message, 500);

        // Decrement stock
        for (const item of orderItems) {
          const { data: product } = await supabase
            .from("products")
            .select("stock_quantity")
            .eq("id", item.product_id)
            .maybeSingle();
          if (product) {
            await supabase
              .from("products")
              .update({ stock_quantity: product.stock_quantity - item.quantity })
              .eq("id", item.product_id);
          }
        }

        return jsonResponse({ order, order_items: itemsWithOrderId }, 201);
      }

      if (method === "PUT" && id) {
        const body = await parseBody(req);
        const updates: Record<string, unknown> = {};
        if (body.status) updates.status = body.status;
        if (body.total_amount !== undefined) updates.total_amount = body.total_amount;

        const { data, error } = await supabase
          .from("orders")
          .update(updates)
          .eq("id", id)
          .select()
          .maybeSingle();
        if (error) return errorResponse(error.message, 400);
        if (!data) return errorResponse("Order not found", 404);
        return jsonResponse({ order: data });
      }
      return errorResponse("Method not allowed on orders", 405);
    }

    // ============ HEALTH ============
    if (resource === "health" || resource === "") {
      return jsonResponse({
        status: "ok",
        service: "customer-api",
        endpoints: [
          "GET /customer-api/products",
          "GET /customer-api/customers?telegram_chat_id=X",
          "POST /customer-api/customers",
          "PUT /customer-api/customers/:id",
          "GET /customer-api/orders?telegram_chat_id=X",
          "POST /customer-api/orders",
          "PUT /customer-api/orders/:id",
        ],
      });
    }

    return errorResponse(`Unknown resource: ${resource}`, 404);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Internal server error", 500);
  }
});

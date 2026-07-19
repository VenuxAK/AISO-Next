import { useState, useRef, useEffect } from "react";
import type { Product } from "@/types/database";
import { useTranslation } from "@/i18n/useTranslation";
import { useAppStore } from "@/store/useAppStore";
import { processAgentMessage } from "@/lib/agent";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Send, Trash2, Bot, User } from "lucide-react";

export default function ChatPage() {
  const { t, locale } = useTranslation();
  const {
    chatMessages,
    addChatMessage,
    clearChat,
    products,
    aiSettings,
    addProduct,
    updateProduct,
    removeProduct,
    restockProduct,
    addSystemLog,
  } = useAppStore();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages]);

  useEffect(() => {
    if (!initialized.current && chatMessages.length === 0) {
      initialized.current = true;
      addChatMessage({ role: "system", content: t("chat_system_welcome") });
    }
  }, [chatMessages.length]);

  async function handleSend() {
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput("");
    addChatMessage({ role: "user", content: userMsg });
    setLoading(true);

    try {
      // Build history from existing chat messages (exclude system messages)
      const history = chatMessages
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        }));

      const result = await processAgentMessage(
        userMsg,
        aiSettings.apiKey,
        aiSettings.model,
        products,
        locale,
        history,
      );

      if (result.type === "add_product" && result.payload) {
        const p = result.payload;
        const newProduct = await addProduct({
          name: p.name as string,
          description: (p.description as string) || null,
          sale_price: (p.sale_price as number) || 0,
          cost_price: (p.cost_price as number) || 0,
          stock_quantity: (p.stock_quantity as number) || 0,
          low_stock_threshold: (p.low_stock_threshold as number) || 5,
          is_active: true,
        });
        addSystemLog({
          type: "success",
          message: `Product added: ${newProduct?.name || p.name}`,
          source: "AI Agent",
        });
      }

      if (result.type === "update_product" && result.payload) {
        const id = result.payload.id as number;
        const updates = result.payload.updates as Partial<Product>;
        if (id && updates) {
          await updateProduct(id, updates);
          addSystemLog({
            type: "info",
            message: `Product updated: ${result.payload.product_name || id}`,
            source: "AI Agent",
          });
        }
      }

      if (result.type === "delete_product" && result.payload) {
        const id = result.payload.id as number;
        if (id) {
          await removeProduct(id);
          addSystemLog({
            type: "warning",
            message: `Product deleted: ${result.payload.product_name}`,
            source: "AI Agent",
          });
        }
      }

      if (result.type === "restock_product" && result.payload) {
        const id = result.payload.id as number;
        const qty = (result.payload.quantity as number) || 50;
        const newCost = (result.payload.new_cost_per_unit as number) || 0;
        if (id) {
          await restockProduct(id, qty, newCost);
          addSystemLog({
            type: "success",
            message: `Restocked: ${result.payload.product_name} +${qty}`,
            source: "AI Agent",
          });
        }
      }

      addChatMessage({ role: "assistant", content: result.message });
    } catch {
      addChatMessage({
        role: "assistant",
        content:
          locale === "mm"
            ? "တောင်းပန်ပါတယ်၊ error တစ်ခု ဖြစ်သွားပါတယ်။ ထပ်ကြိုးစားပါ။"
            : "Sorry, an error occurred. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t("chat_title")}
        </h1>
        <Button variant="outline" size="sm" onClick={clearChat}>
          <Trash2 className="mr-1 h-4 w-4" />
          {t("chat_clear")}
        </Button>
      </div>

      <Card className="flex flex-1 flex-col overflow-hidden">
        <CardHeader className="border-b py-3">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm">KATCHY VERSE AI</CardTitle>
            <Badge variant="secondary" className="text-xs">
              {aiSettings.apiKey ? aiSettings.model : "Mock Agent"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="flex-1 overflow-y-auto p-4" ref={scrollRef}>
          <div className="space-y-4">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role !== "user" && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <Bot className="h-4 w-4 text-primary" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : msg.role === "system"
                        ? "bg-muted text-muted-foreground italic"
                        : "bg-secondary text-secondary-foreground"
                  }`}
                >
                  <pre className="whitespace-pre-wrap font-sans">
                    {msg.content}
                  </pre>
                </div>
                {msg.role === "user" && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <Bot className="h-4 w-4 text-primary" />
                </div>
                <div className="rounded-lg bg-secondary px-3 py-2">
                  <div className="flex gap-1">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:0.1s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:0.2s]" />
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>

        <div className="border-t p-3">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t("chat_placeholder")}
              disabled={loading}
            />
            <Button
              onClick={handleSend}
              disabled={loading || !input.trim()}
              size="icon"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

import { useTranslation } from "@/i18n/useTranslation";
import { useAppStore } from "@/store/useAppStore";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Package,
  BarChart3,
  MessageSquare,
  Globe,
  Bot,
  Send,
  ShoppingBag,
  CheckCircle2,
} from "lucide-react";
import { useEffect, useState } from "react";

type ChatStep = {
  role: "customer" | "bot";
  textKey: "tg_q1" | "tg_a1" | "tg_q2" | "tg_a2" | "tg_q3" | "tg_a3";
};

const CHAT_SCRIPT: ChatStep[] = [
  { role: "customer", textKey: "tg_q1" },
  { role: "bot", textKey: "tg_a1" },
  { role: "customer", textKey: "tg_q2" },
  { role: "bot", textKey: "tg_a2" },
  { role: "customer", textKey: "tg_q3" },
  { role: "bot", textKey: "tg_a3" },
];

function TelegramWorkflowDemo() {
  const { t } = useTranslation();
  const [visibleCount, setVisibleCount] = useState(0);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    if (visibleCount >= CHAT_SCRIPT.length) {
      const reset = setTimeout(() => setVisibleCount(0), 4000);
      return () => clearTimeout(reset);
    }

    const isBotNext = CHAT_SCRIPT[visibleCount]?.role === "bot";
    if (isBotNext && visibleCount > 0) {
      setIsTyping(true);
      const showTimer = setTimeout(() => {
        setIsTyping(false);
        setVisibleCount((c) => c + 1);
      }, 1400);
      return () => clearTimeout(showTimer);
    }

    const timer = setTimeout(() => setVisibleCount((c) => c + 1), 900);
    return () => clearTimeout(timer);
  }, [visibleCount]);

  return (
    <div className="relative mx-auto w-full max-w-md">
      {/* Phone frame */}
      <div className="relative overflow-hidden rounded-[2rem] border border-border-subtle bg-card shadow-2xl">
        {/* Telegram header */}
        <div className="flex items-center gap-3 border-b border-border-subtle bg-primary px-4 py-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-foreground/10">
            <Bot className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-primary-foreground">
              KATCHY VERSE Store Bot
            </span>
            <span className="flex items-center gap-1 text-xs text-primary-foreground/70">
              <span className="pulse-emerald inline-block h-1.5 w-1.5 rounded-full bg-success" />
              online
            </span>
          </div>
        </div>

        {/* Chat body */}
        <div className="flex h-80 flex-col gap-2 overflow-y-auto bg-muted/30 p-4">
          {CHAT_SCRIPT.slice(0, visibleCount).map((step, i) => {
            const isBot = step.role === "bot";
            return (
              <div
                key={i}
                className={`msg-in flex ${isBot ? "justify-start" : "justify-end"}`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm shadow-sm ${
                    isBot
                      ? "rounded-bl-sm bg-card text-card-foreground"
                      : "rounded-br-sm bg-primary text-primary-foreground"
                  }`}
                >
                  {t(step.textKey)}
                </div>
              </div>
            );
          })}

          {isTyping && (
            <div className="msg-in flex justify-start">
              <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-card px-3 py-3 shadow-sm">
                <span
                  className="typing-dot h-1.5 w-1.5 rounded-full bg-muted-foreground"
                  style={{ animationDelay: "0s" }}
                />
                <span
                  className="typing-dot h-1.5 w-1.5 rounded-full bg-muted-foreground"
                  style={{ animationDelay: "0.2s" }}
                />
                <span
                  className="typing-dot h-1.5 w-1.5 rounded-full bg-muted-foreground"
                  style={{ animationDelay: "0.4s" }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Input bar (decorative) */}
        <div className="flex items-center gap-2 border-t border-border-subtle bg-card px-3 py-2">
          <div className="flex-1 rounded-full bg-muted px-3 py-2 text-xs text-muted-foreground">
            {t("tg_input_placeholder")}
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary">
            <Send className="h-4 w-4 text-primary-foreground" />
          </div>
        </div>
      </div>

      {/* Floating workflow badges */}
      <div className="absolute -right-4 top-16 hidden md:block">
        <div className="msg-in flex items-center gap-1.5 rounded-lg border border-border-subtle bg-card px-2.5 py-1.5 text-xs font-medium shadow-md">
          <CheckCircle2 className="h-3.5 w-3.5 text-success" />
          <span>{t("tg_badge_order")}</span>
        </div>
      </div>
      <div className="absolute -left-4 bottom-24 hidden md:block">
        <div className="msg-in flex items-center gap-1.5 rounded-lg border border-border-subtle bg-card px-2.5 py-1.5 text-xs font-medium shadow-md">
          <ShoppingBag className="h-3.5 w-3.5 text-primary" />
          <span>{t("tg_badge_inventory")}</span>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { t } = useTranslation();
  const { locale, setLocale } = useAppStore();

  return (
    <div className="min-h-screen bg-background font-display">
      <header className="sticky top-0 z-50 border-b border-border-subtle bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary">
              <span className="text-sm font-bold text-primary-foreground">
                A
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-base font-bold leading-tight">
                KATCHY VERSE
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocale(locale === "en" ? "mm" : "en")}
            >
              <Globe className="mr-1 h-4 w-4" />
              {locale === "en" ? "MM" : "EN"}
            </Button>
            <Link to="/login">
              <Button size="sm">{t("login")}</Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-20 text-center">
        <Badge variant="secondary" className="mb-4">
          {t("app_tagline")}
        </Badge>
        <h1 className="scroll-m-20 text-4xl font-extrabold tracking-tight lg:text-5xl">
          {t("landing_hero_title")}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-xl text-muted-foreground">
          {t("landing_hero_subtitle")}
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Link to="/login">
            <Button size="lg">{t("landing_cta")}</Button>
          </Link>
        </div>
      </section>

      {/* Telegram chatbot workflow feature */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div>
            <Badge variant="secondary" className="mb-3">
              <Bot className="mr-1 h-3 w-3" />
              {t("tg_badge")}
            </Badge>
            <h2 className="scroll-m-20 text-3xl font-bold tracking-tight">
              {t("landing_feature_tg_title")}
            </h2>
            <p className="mt-3 text-muted-foreground">
              {t("landing_feature_tg_desc")}
            </p>
            <ul className="mt-6 space-y-3">
              <li className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <span>{t("tg_feature_1")}</span>
              </li>
              <li className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <span>{t("tg_feature_2")}</span>
              </li>
              <li className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <span>{t("tg_feature_3")}</span>
              </li>
            </ul>
          </div>
          <TelegramWorkflowDemo />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="border-border-subtle">
            <CardHeader>
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <CardTitle className="mt-3">
                {t("landing_feature_1_title")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                {t("landing_feature_1_desc")}
              </p>
            </CardContent>
          </Card>

          <Card className="border-border-subtle">
            <CardHeader>
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-success/10">
                <BarChart3 className="h-5 w-5 text-success" />
              </div>
              <CardTitle className="mt-3">
                {t("landing_feature_2_title")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                {t("landing_feature_2_desc")}
              </p>
            </CardContent>
          </Card>

          <Card className="border-border-subtle">
            <CardHeader>
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
                <MessageSquare className="h-5 w-5 text-primary" />
              </div>
              <CardTitle className="mt-3">
                {t("landing_feature_3_title")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                {t("landing_feature_3_desc")}
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="scroll-m-20 text-center text-3xl font-semibold tracking-tight">
          {t("landing_pricing_title")}
        </h2>
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:max-w-3xl lg:mx-auto">
          <Card className="border-border-subtle">
            <CardHeader>
              <CardTitle>{t("landing_pricing_free")}</CardTitle>
              <p className="text-3xl font-bold">$0</p>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                {t("landing_pricing_free_desc")}
              </p>
            </CardContent>
          </Card>
          <Card className="border-primary">
            <CardHeader>
              <CardTitle>{t("landing_pricing_pro")}</CardTitle>
              <p className="text-3xl font-bold">
                {t("landing_pricing_pro_price")}
              </p>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                {t("landing_pricing_pro_desc")}
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <footer className="border-t border-border-subtle py-8">
        <div className="mx-auto max-w-6xl px-4 text-center text-sm text-muted-foreground">
          KATCHY VERSE - Autonomous Inventory & Sales OS
        </div>
      </footer>
    </div>
  );
}

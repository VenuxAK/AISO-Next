import { useState, useEffect } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "@/i18n/useTranslation";
import { useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  MessageSquare,
  Settings,
  Menu,
  Globe,
  LogOut,
  X,
  AlertTriangle,
  FileText,
  Bot,
  LifeBuoy,
} from "lucide-react";

function NavLinks({ onClose }: { onClose?: () => void }) {
  const { t } = useTranslation();
  const location = useLocation();

  const links = [
    { to: "/admin", icon: LayoutDashboard, label: t("nav_dashboard") },
    { to: "/admin/products", icon: Package, label: t("nav_products") },
    { to: "/admin/orders", icon: ShoppingCart, label: t("nav_orders") },
    { to: "/admin/reports", icon: FileText, label: t("nav_reports") },
    { to: "/admin/chat", icon: MessageSquare, label: t("nav_chat") },
  ];

  return (
    <nav className="flex flex-col gap-1">
      {links.map((link) => {
        const isActive = location.pathname === link.to;
        return (
          <Link
            key={link.to}
            to={link.to}
            onClick={onClose}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            }`}
          >
            <link.icon className="h-4 w-4" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

function SettingsDrawer() {
  const { t } = useTranslation();
  const { aiSettings, setAISettings } = useAppStore();
  const [localKey, setLocalKey] = useState(aiSettings.apiKey);
  const [localModel, setLocalModel] = useState(aiSettings.model);
  const [localAutoRestock, setLocalAutoRestock] = useState(
    aiSettings.autoRestock,
  );
  const [saved, setSaved] = useState(false);

  function handleSave() {
    setAISettings({
      apiKey: localKey,
      model: localModel,
      autoRestock: localAutoRestock,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon">
          <Settings className="h-4 w-4" />
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{t("settings_title")}</SheetTitle>
        </SheetHeader>
        <div className="mt-6 space-y-6">
          <div className="space-y-2">
            <Label>{t("settings_groq_key")}</Label>
            <Input
              type="password"
              value={localKey}
              onChange={(e) => setLocalKey(e.target.value)}
              placeholder="sk-or-v1-..."
            />
          </div>

          <div className="space-y-2">
            <Label>{t("settings_groq_model")}</Label>
            <select
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
              value={localModel}
              onChange={(e) => setLocalModel(e.target.value)}
            >
              <optgroup label="Google Gemini (via OpenRouter)">
                <option value="google/gemini-2.5-pro">Gemini 2.5 Pro</option>
                <option value="google/gemini-2.5-flash">
                  Gemini 2.5 Flash
                </option>
                <option value="google/gemini-2.5-flash-lite">
                  Gemini 2.5 Flash Lite
                </option>
              </optgroup>
            </select>
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="space-y-0.5">
              <Label>{t("settings_auto_restock")}</Label>
              <p className="text-xs text-muted-foreground">
                {t("settings_auto_restock_desc")}
              </p>
            </div>
            <Switch
              checked={localAutoRestock}
              onCheckedChange={setLocalAutoRestock}
            />
          </div>

          <Button onClick={handleSave} className="w-full">
            {saved ? t("settings_saved") : t("settings_save")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function NotificationBanner() {
  const { notifications, dismissNotification } = useAppStore();

  if (notifications.length === 0) return null;

  return (
    <div className="space-y-2 border-b bg-destructive/5 px-4 py-2">
      {notifications.map((n) => (
        <div key={n.id} className="flex items-center gap-2 text-sm">
          <AlertTriangle className="h-4 w-4 text-destructive" />
          <span className="flex-1">{n.message}</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => dismissNotification(n.id)}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      ))}
    </div>
  );
}

export default function AdminLayout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    locale,
    setLocale,
    products,
    aiSettings,
    addNotification,
    restockProduct,
    addSystemLog,
    logout,
  } = useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const outOfStock = products.filter(
      (p) => p.stock_quantity === 0 && p.is_active,
    );
    outOfStock.forEach((p) => {
      const msg =
        locale === "mm"
          ? `သတိပေးချက်: ${p.name} လက်ကျန်ပြတ်တောက်သွားပါပြီ!`
          : `STOCK OUT: ${p.name} is out of stock!`;

      const existing = useAppStore.getState().notifications;
      if (
        !existing.some(
          (n) => n.message.includes(p.name) && n.type === "stockout",
        )
      ) {
        addNotification(msg, "stockout");

        if (aiSettings.autoRestock) {
          restockProduct(p.id, 50, p.cost_price);
          const restockMsg =
            locale === "mm"
              ? `${p.name} အလိုအလျောက် ဖြည့်ပြီး: +50 ယူနစ်`
              : `Auto-restocked ${p.name}: +50 units (WAC updated)`;
          addNotification(restockMsg, "restock");
          addSystemLog({
            type: "success",
            message: restockMsg,
            source: "Auto-Restock",
          });
        }
      }
    });
  }, [
    products,
    aiSettings.autoRestock,
    locale,
    addNotification,
    restockProduct,
    addSystemLog,
  ]);

  return (
    <div className="flex h-screen bg-background">
      {/* Desktop Sidebar - 280px */}
      <aside className="hidden w-[280px] flex-col border-r border-border-subtle bg-sidebar p-5 lg:flex">
        {/* Brand */}
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary">
            <span className="text-sm font-bold text-primary-foreground">K</span>
          </div>
          <div className="flex flex-col">
            <span className="text-base font-bold leading-tight">
              KATCHY VERSE
            </span>
          </div>
        </div>

        {/* Mid: nav */}
        <NavLinks />

        {/* Footer: AI Agent status + utility links */}
        <div className="mt-auto space-y-3 border-t border-border-subtle pt-4">
          <div className="flex items-center gap-2 rounded-md bg-success/10 px-3 py-2 text-xs font-medium text-success">
            <span className="relative flex h-2 w-2">
              <span className="pulse-emerald absolute inline-flex h-full w-full rounded-full bg-success" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
            </span>
            <span className="flex items-center gap-1.5">
              <Bot className="h-3.5 w-3.5" />
              AI Agent Active
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <Link
              to="/admin/settings"
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <LifeBuoy className="h-4 w-4" />
              Support
            </Link>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start px-3 text-muted-foreground"
              onClick={() => {
                logout();
                navigate("/");
              }}
            >
              <LogOut className="mr-3 h-4 w-4" />
              {t("nav_logout")}
            </Button>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border-subtle bg-card px-6">
          <div className="flex items-center gap-2">
            {/* Mobile hamburger */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-4">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary">
                      <span className="text-xs font-bold text-primary-foreground">
                        A
                      </span>
                    </div>
                    KATCHY VERSE
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-4">
                  <NavLinks onClose={() => setMobileOpen(false)} />
                </div>
              </SheetContent>
            </Sheet>
            <span className="text-sm font-medium lg:hidden">KATCHY VERSE</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLocale(locale === "en" ? "mm" : "en")}
            >
              <Globe className="mr-1 h-4 w-4" />
              {locale === "en" ? "မြန်မာ" : "EN"}
            </Button>
            <SettingsDrawer />
          </div>
        </header>

        <NotificationBanner />

        {/* Page content - 32px global margin */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

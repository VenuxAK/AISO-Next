import { useTranslation } from "@/i18n/useTranslation";
import { useAppStore } from "@/store/useAppStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DollarSign,
  TrendingUp,
  AlertTriangle,
  ShoppingCart,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

export default function DashboardPage() {
  const { t, locale } = useTranslation();
  const { orders, orderItems, products, loading } = useAppStore();

  const deliveredOrders = orders.filter((o) => o.status === "delivered");
  const totalRevenue = deliveredOrders.reduce((s, o) => s + o.total_amount, 0);

  const totalProfit = orderItems.reduce((sum, item) => {
    const order = orders.find((o) => o.id === item.order_id);
    if (order?.status === "delivered") {
      return sum + (item.unit_price - item.unit_cost) * item.quantity;
    }
    return sum;
  }, 0);

  const lowStockProducts = products.filter(
    (p) => p.is_active && p.stock_quantity <= p.low_stock_threshold,
  );
  const activeOrders = orders.filter(
    (o) => o.status === "pending" || o.status === "confirmed",
  );

  // Build sales trend from real delivered orders grouped by day (last 7 days)
  const today = new Date();
  const salesData = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    const dayLabel = d.toLocaleDateString(locale === "mm" ? "my-MM" : "en-US", {
      weekday: "short",
    });
    const daySales = deliveredOrders
      .filter((o) => o.created_at.slice(0, 10) === key)
      .reduce((s, o) => s + o.total_amount, 0);
    return { day: dayLabel, sales: daySales };
  });

  const currency = locale === "mm" ? "ကျပ်" : "Ks";

  return (
    <div className="space-y-6">
      {loading ? (
        <div className="p-8 text-center text-sm text-muted-foreground">
          Loading dashboard...
        </div>
      ) : (
        <>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("dashboard_title")}
          </h1>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t("dashboard_revenue")}
                </CardTitle>
                {/* <DollarSign className="h-4 w-4 text-muted-foreground" /> */}
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {totalRevenue.toLocaleString()} {currency}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t("dashboard_profit")}
                </CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {totalProfit.toLocaleString()} {currency}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t("dashboard_low_stock")}
                </CardTitle>
                <AlertTriangle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{lowStockProducts.length}</p>
                {/* {lowStockProducts.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {lowStockProducts.slice(0, 3).map((p) => (
                      <Badge key={p.id} variant="secondary" className="text-xs">
                        {p.name.slice(0, 15)}
                      </Badge>
                    ))}
                  </div>
                )} */}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t("dashboard_orders")}
                </CardTitle>
                <ShoppingCart className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{activeOrders.length}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">
                {t("dashboard_sales_trend")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={salesData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      className="stroke-border"
                    />
                    <XAxis
                      dataKey="day"
                      className="text-xs"
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis className="text-xs" tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="sales"
                      stroke="var(--primary)"
                      fill="var(--primary)"
                      fillOpacity={0.1}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

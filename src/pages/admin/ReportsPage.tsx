import { useTranslation } from '@/i18n/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { FileText, TrendingUp, DollarSign, ShoppingBag } from 'lucide-react';

export default function ReportsPage() {
  const { t, locale } = useTranslation();
  const { salesReports, loading } = useAppStore();
  const currency = locale === 'mm' ? 'ကျပ်' : 'Ks';

  function formatNumber(n: number) {
    return Number(n).toLocaleString(undefined, { maximumFractionDigits: 0 });
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString(locale === 'mm' ? 'my-MM' : 'en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  const totalSales = salesReports.reduce((s, r) => s + Number(r.total_sales), 0);
  const totalProfit = salesReports.reduce((s, r) => s + Number(r.total_profit), 0);
  const totalOrders = salesReports.reduce(
    (s, r) => s + ((r.raw_transactional_data?.order_count as number) || 0),
    0
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('reports_title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('reports_subtitle')}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t('reports_sales')}
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {formatNumber(totalSales)} {currency}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t('reports_profit')}
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {formatNumber(totalProfit)} {currency}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t('reports_orders')}
            </CardTitle>
            <ShoppingBag className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{totalOrders}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-4 w-4" />
            {t('reports_title')}
          </CardTitle>
          <CardDescription>{t('reports_subtitle')}</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading reports...</div>
          ) : salesReports.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              {t('reports_empty')}
            </div>
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="uppercase tracking-wider text-xs">
                        {t('reports_date')}
                      </TableHead>
                      <TableHead className="text-right uppercase tracking-wider text-xs">
                        {t('reports_sales')}
                      </TableHead>
                      <TableHead className="text-right uppercase tracking-wider text-xs">
                        {t('reports_profit')}
                      </TableHead>
                      <TableHead className="text-right uppercase tracking-wider text-xs">
                        {t('reports_orders')}
                      </TableHead>
                      <TableHead className="text-right uppercase tracking-wider text-xs">
                        {t('reports_items')}
                      </TableHead>
                      <TableHead className="text-right uppercase tracking-wider text-xs">
                        {t('reports_aov')}
                      </TableHead>
                      <TableHead className="text-right uppercase tracking-wider text-xs">
                        {t('reports_margin')}
                      </TableHead>
                      <TableHead className="uppercase tracking-wider text-xs">
                        {t('reports_type')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {salesReports.map((r) => {
                      const raw = r.raw_transactional_data || {};
                      const orderCount = (raw.order_count as number) || 0;
                      const itemCount = (raw.item_count as number) || 0;
                      const aov = (raw.aov as number) || 0;
                      const margin = (raw.margin as number) || 0;
                      return (
                        <TableRow key={r.id} className="hover:bg-muted/50">
                          <TableCell className="font-medium">{formatDate(r.report_date)}</TableCell>
                          <TableCell className="text-right font-mono text-sm">
                            {formatNumber(r.total_sales)} {currency}
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm text-success">
                            {formatNumber(r.total_profit)} {currency}
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm">{orderCount}</TableCell>
                          <TableCell className="text-right font-mono text-sm">{itemCount}</TableCell>
                          <TableCell className="text-right font-mono text-sm">
                            {formatNumber(aov)} {currency}
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm">
                            {margin.toFixed(1)}%
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-xs">
                              {t('reports_daily')}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-3 p-4 md:hidden">
                {salesReports.map((r) => {
                  const raw = r.raw_transactional_data || {};
                  const orderCount = (raw.order_count as number) || 0;
                  const margin = (raw.margin as number) || 0;
                  return (
                    <div key={r.id} className="rounded-lg border p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{formatDate(r.report_date)}</span>
                        <Badge variant="secondary" className="text-xs">
                          {t('reports_daily')}
                        </Badge>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-muted-foreground">{t('reports_sales')}: </span>
                          <span className="font-mono">
                            {formatNumber(r.total_sales)} {currency}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">{t('reports_profit')}: </span>
                          <span className="font-mono text-success">
                            {formatNumber(r.total_profit)} {currency}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">{t('reports_orders')}: </span>
                          <span className="font-mono">{orderCount}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">{t('reports_margin')}: </span>
                          <span className="font-mono">{margin.toFixed(1)}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

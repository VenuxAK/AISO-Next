import { useState } from "react";
import { useTranslation } from "@/i18n/useTranslation";
import { useAppStore } from "@/store/useAppStore";
import type { Order } from "@/types/database";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Send } from "lucide-react";

const ORDER_STATUSES: Order["status"][] = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
];

const PAGE_SIZE = 8;

export default function OrdersPage() {
  const { t, locale } = useTranslation();
  const {
    orders,
    customers,
    products,
    orderItems,
    loading,
    updateOrderStatus,
  } = useAppStore();
  const currency = locale === "mm" ? "ကျပ်" : "Ks";
  const [page, setPage] = useState(1);

  function getCustomer(customerId: number | null) {
    if (customerId == null) return null;
    return customers.find((c) => c.id === customerId) || null;
  }

  function getProductsLabel(orderId: number) {
    const items = orderItems.filter((oi) => oi.order_id === orderId);
    if (items.length === 0) return null;

    const names = items.map((item) => {
      const product = products.find((p) => p.id === item.product_id);
      const name = product?.name || "Unknown";
      return item.quantity > 1 ? `${name} x${item.quantity}` : name;
    });

    return names.join(", ");
  }

  function getStatusBadge(status: string) {
    const key = `orders_${status}` as Parameters<typeof t>[0];
    const variants: Record<string, string> = {
      pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
      confirmed: "bg-blue-100 text-blue-800 border-blue-200",
      shipped: "bg-purple-100 text-purple-800 border-purple-200",
      delivered: "bg-green-100 text-green-800 border-green-200",
      cancelled: "bg-red-100 text-red-800 border-red-200",
    };
    return <Badge className={variants[status] || ""}>{t(key)}</Badge>;
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString(
      locale === "mm" ? "my-MM" : "en-US",
      {
        month: "short",
        day: "numeric",
        year: "numeric",
      },
    );
  }

  const totalPages = Math.max(1, Math.ceil(orders.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pagedOrders = orders.slice(start, start + PAGE_SIZE);

  function goToPage(p: number) {
    setPage(p);
  }

  function renderPageLinks() {
    const links: React.ReactNode[] = [];
    const maxLinks = 5;
    let startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, startPage + maxLinks - 1);
    startPage = Math.max(1, endPage - maxLinks + 1);

    for (let i = startPage; i <= endPage; i++) {
      links.push(
        <PaginationItem key={i}>
          <PaginationLink
            isActive={i === currentPage}
            onClick={(e) => {
              e.preventDefault();
              goToPage(i);
            }}
            className="cursor-pointer"
          >
            {i}
          </PaginationLink>
        </PaginationItem>,
      );
    }
    return links;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">
        {t("orders_title")}
      </h1>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              Loading orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No orders found.
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("orders_id")}</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Item</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Address</TableHead>
                      <TableHead>Platform</TableHead>
                      <TableHead className="text-right">
                        {t("orders_amount")}
                      </TableHead>
                      <TableHead>{t("orders_status")}</TableHead>
                      <TableHead>{t("orders_date")}</TableHead>
                      <TableHead className="text-right">
                        Change Status
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  {/* <TableBody>
                    {pagedOrders.map((order) => {
                      const customer = getCustomer(order.customer_id);
                      return (
                        <TableRow key={order.id}>
                          <TableCell className="font-mono text-sm">
                            #{order.id}
                          </TableCell>
                          <TableCell className="font-medium">
                            {customer?.name || (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="font-medium">
                            {products.map(product => {
                              const orderId = order.id;
                              const productName = product.name ===orderId;
                              return ${`productName`};
                            })}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {customer?.phone || "—"}
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                            {customer?.address || "—"}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="gap-1">
                              <Send className="h-3 w-3" />
                              Telegram
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {order.total_amount.toLocaleString()} {currency}
                          </TableCell>
                          <TableCell>{getStatusBadge(order.status)}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {formatDate(order.created_at)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Select
                              value={order.status}
                              onValueChange={(value) =>
                                updateOrderStatus(
                                  order.id,
                                  value as Order["status"],
                                )
                              }
                            >
                              <SelectTrigger className="ml-auto h-8 w-[140px] text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {ORDER_STATUSES.map((status) => (
                                  <SelectItem
                                    key={status}
                                    value={status}
                                    className="text-xs"
                                  >
                                    {t(
                                      `orders_${status}` as Parameters<
                                        typeof t
                                      >[0],
                                    )}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody> */}
                  <TableBody>
                    {pagedOrders.map((order) => {
                      const customer = getCustomer(order.customer_id);
                      // FIX: order has no product_id — products come from
                      // OrderItem rows (order_id -> product_id), possibly many per order.
                      const productsLabel = getProductsLabel(order.id);
                      return (
                        <TableRow key={order.id}>
                          <TableCell className="font-mono text-sm">
                            #{order.id}
                          </TableCell>
                          <TableCell className="font-medium">
                            {customer?.name || (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate text-sm">
                            {productsLabel || (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {customer?.phone || "—"}
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                            {customer?.address || "—"}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="gap-1">
                              <Send className="h-3 w-3" />
                              Telegram
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {order.total_amount.toLocaleString()} {currency}
                          </TableCell>
                          <TableCell>{getStatusBadge(order.status)}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {formatDate(order.created_at)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Select
                              value={order.status}
                              onValueChange={(value) =>
                                updateOrderStatus(
                                  order.id,
                                  value as Order["status"],
                                )
                              }
                            >
                              <SelectTrigger className="ml-auto h-8 w-[140px] text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {ORDER_STATUSES.map((status) => (
                                  <SelectItem
                                    key={status}
                                    value={status}
                                    className="text-xs"
                                  >
                                    {t(
                                      `orders_${status}` as Parameters<
                                        typeof t
                                      >[0],
                                    )}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile cards */}
              <div className="space-y-3 p-4 md:hidden">
                {pagedOrders.map((order) => {
                  const customer = getCustomer(order.customer_id);
                  return (
                    <div key={order.id} className="rounded-lg border p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm">#{order.id}</span>
                        {getStatusBadge(order.status)}
                      </div>
                      {customer && (
                        <div className="mt-2 space-y-1 text-sm">
                          <p className="font-medium">{customer.name}</p>
                          <p className="text-muted-foreground">
                            {customer.phone || "—"}
                          </p>
                          <p className="text-muted-foreground">
                            {customer.address || "—"}
                          </p>
                          <Badge variant="outline" className="gap-1">
                            <Send className="h-3 w-3" />
                            Telegram
                          </Badge>
                        </div>
                      )}
                      <div className="mt-2 flex items-center justify-between text-sm">
                        <span className="font-medium">
                          {order.total_amount.toLocaleString()} {currency}
                        </span>
                        <span className="text-muted-foreground">
                          {formatDate(order.created_at)}
                        </span>
                      </div>
                      <div className="mt-3">
                        <Select
                          value={order.status}
                          onValueChange={(value) =>
                            updateOrderStatus(
                              order.id,
                              value as Order["status"],
                            )
                          }
                        >
                          <SelectTrigger className="h-8 w-full text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ORDER_STATUSES.map((status) => (
                              <SelectItem
                                key={status}
                                value={status}
                                className="text-xs"
                              >
                                {t(
                                  `orders_${status}` as Parameters<typeof t>[0],
                                )}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-border-subtle px-4 py-3">
                  <p className="text-xs text-muted-foreground">
                    Showing {start + 1}–
                    {Math.min(start + PAGE_SIZE, orders.length)} of{" "}
                    {orders.length}
                  </p>
                  <Pagination className="mx-0 w-auto">
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={(e) => {
                            e.preventDefault();
                            if (currentPage > 1) goToPage(currentPage - 1);
                          }}
                          className={
                            currentPage === 1
                              ? "pointer-events-none opacity-50"
                              : "cursor-pointer"
                          }
                        />
                      </PaginationItem>

                      {renderPageLinks()}

                      <PaginationItem>
                        <PaginationNext
                          onClick={(e) => {
                            e.preventDefault();
                            if (currentPage < totalPages)
                              goToPage(currentPage + 1);
                          }}
                          className={
                            currentPage === totalPages
                              ? "pointer-events-none opacity-50"
                              : "cursor-pointer"
                          }
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

import { useState } from 'react';
import { useTranslation } from '@/i18n/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';

const PAGE_SIZE = 8;

export default function ProductsPage() {
  const { t, locale } = useTranslation();
  const { products, loading } = useAppStore();
  const currency = locale === 'mm' ? 'ကျပ်' : 'Ks';
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pagedProducts = products.slice(start, start + PAGE_SIZE);

  function getStockBadge(product: typeof products[0]) {
    if (!product) return null;
    if (product.stock_quantity === 0) {
      return <Badge variant="destructive">{t('products_out_of_stock')}</Badge>;
    }
    if (product.stock_quantity <= product.low_stock_threshold) {
      return <Badge className="bg-amber-500/15 text-amber-700 border-amber-200">{t('products_low_stock')}</Badge>;
    }
    return <Badge variant="secondary">{t('products_active')}</Badge>;
  }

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
          <PaginationLink isActive={i === currentPage} onClick={() => goToPage(i)}>
            {i}
          </PaginationLink>
        </PaginationItem>
      );
    }
    return links;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">{t('products_title')}</h1>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading products...</div>
          ) : products.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">No products found.</div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('products_name')}</TableHead>
                      <TableHead className="text-right">{t('products_price')}</TableHead>
                      <TableHead className="text-right">{t('products_cost')}</TableHead>
                      <TableHead className="text-right">{t('products_stock')}</TableHead>
                      <TableHead>{t('products_status')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pagedProducts.map((product) => (
                      <TableRow
                        key={product.id}
                        className={
                          product.stock_quantity > 0 && product.stock_quantity <= product.low_stock_threshold
                            ? 'bg-amber-50/50 dark:bg-amber-950/10'
                            : product.stock_quantity === 0
                              ? 'bg-destructive/5'
                              : ''
                        }
                      >
                        <TableCell className="font-medium">{product.name}</TableCell>
                        <TableCell className="text-right">
                          {product.sale_price.toLocaleString()} {currency}
                        </TableCell>
                        <TableCell className="text-right">
                          {product.cost_price.toLocaleString()} {currency}
                        </TableCell>
                        <TableCell className="text-right">{product.stock_quantity}</TableCell>
                        <TableCell>{getStockBadge(product)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile cards */}
              <div className="space-y-3 p-4 md:hidden">
                {pagedProducts.map((product) => (
                  <div
                    key={product.id}
                    className={`rounded-lg border p-3 ${
                      product.stock_quantity > 0 && product.stock_quantity <= product.low_stock_threshold
                        ? 'border-amber-200 bg-amber-50/50 dark:bg-amber-950/10'
                        : product.stock_quantity === 0
                          ? 'border-destructive/30 bg-destructive/5'
                          : ''
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <p className="font-medium">{product.name}</p>
                      {getStockBadge(product)}
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2 text-sm text-muted-foreground">
                      <div>
                        <p className="text-xs">{t('products_price')}</p>
                        <p className="font-medium text-foreground">{product.sale_price.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-xs">{t('products_cost')}</p>
                        <p className="font-medium text-foreground">{product.cost_price.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-xs">{t('products_stock')}</p>
                        <p className="font-medium text-foreground">{product.stock_quantity}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-border-subtle px-4 py-3">
                  <p className="text-xs text-muted-foreground">
                    Showing {start + 1}–{Math.min(start + PAGE_SIZE, products.length)} of {products.length}
                  </p>
                  <Pagination className="mx-0 w-auto">
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={() => goToPage(Math.max(1, currentPage - 1))}
                          className={currentPage === 1 ? 'pointer-events-none opacity-50' : ''}
                        />
                      </PaginationItem>
                      {renderPageLinks()}
                      <PaginationItem>
                        <PaginationNext
                          onClick={() => goToPage(Math.min(totalPages, currentPage + 1))}
                          className={currentPage === totalPages ? 'pointer-events-none opacity-50' : ''}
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

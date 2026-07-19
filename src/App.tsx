import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import { ThemeProvider } from '@/components/theme-provider';
import { useAppStore } from '@/store/useAppStore';
import LandingPage from '@/pages/LandingPage';
import LoginPage from '@/pages/LoginPage';
import AdminLayout from '@/pages/admin/AdminLayout';
import DashboardPage from '@/pages/admin/DashboardPage';
import ProductsPage from '@/pages/admin/ProductsPage';
import OrdersPage from '@/pages/admin/OrdersPage';
import ChatPage from '@/pages/admin/ChatPage';
import ReportsPage from '@/pages/admin/ReportsPage';

function DataLoader({ children }: { children: React.ReactNode }) {
  const loadData = useAppStore((s) => s.loadData);
  useEffect(() => {
    loadData();
  }, [loadData]);
  return <>{children}</>;
}

export default function App() {
  return (
    <ThemeProvider defaultTheme="light" storageKey="aiso-theme">
      <BrowserRouter>
        <DataLoader>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="products" element={<ProductsPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="chat" element={<ChatPage />} />
            </Route>
          </Routes>
        </DataLoader>
      </BrowserRouter>
    </ThemeProvider>
  );
}

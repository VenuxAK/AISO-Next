import { create } from 'zustand';
import type { Product, Order, OrderItem, Customer, SalesReport, SystemLog, ChatMessage, AISettings } from '@/types/database';
import { supabase } from '@/lib/supabase';

interface AppState {
  products: Product[];
  orders: Order[];
  orderItems: OrderItem[];
  customers: Customer[];
  salesReports: SalesReport[];
  systemLogs: SystemLog[];
  chatMessages: ChatMessage[];
  aiSettings: AISettings;
  locale: 'en' | 'mm';
  notifications: { id: string; message: string; type: 'stockout' | 'restock' | 'info' }[];
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;

  loadData: () => Promise<void>;
  login: () => void;
  logout: () => void;
  setLocale: (locale: 'en' | 'mm') => void;
  setAISettings: (settings: Partial<AISettings>) => void;
  addProduct: (product: Omit<Product, 'id' | 'created_at'>) => Promise<Product | null>;
  updateProduct: (id: number, updates: Partial<Product>) => Promise<void>;
  removeProduct: (id: number) => Promise<void>;
  restockProduct: (id: number, qty: number, newCostPerUnit: number) => Promise<void>;
  updateOrderStatus: (id: number, status: Order['status']) => Promise<void>;
  generateEodReport: (date?: string) => Promise<SalesReport | null>;
  addSystemLog: (log: Omit<SystemLog, 'id' | 'timestamp'>) => void;
  addChatMessage: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  clearChat: () => void;
  addNotification: (msg: string, type: 'stockout' | 'restock' | 'info') => void;
  dismissNotification: (id: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  products: [],
  orders: [],
  orderItems: [],
  customers: [],
  salesReports: [],
  systemLogs: [],
  chatMessages: [],
  aiSettings: {
    apiKey: '',
    model: 'google/gemini-2.5-flash',
    autoRestock: false,
  },
  locale: 'en',
  notifications: [],
  loading: false,
  error: null,
  isAuthenticated: false,

  loadData: async () => {
    set({ loading: true, error: null });
    try {
      const [productsRes, ordersRes, orderItemsRes, customersRes, settingsRes, reportsRes] = await Promise.all([
        supabase.from('products').select('*').order('created_at', { ascending: true }),
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('order_items').select('*'),
        supabase.from('customers').select('*'),
        supabase.from('settings').select('id, value'),
        supabase.from('sales_reports').select('*').order('report_date', { ascending: false }),
      ]);

      if (productsRes.error) throw productsRes.error;
      if (ordersRes.error) throw ordersRes.error;
      if (orderItemsRes.error) throw orderItemsRes.error;
      if (customersRes.error) throw customersRes.error;
      if (settingsRes.error) throw settingsRes.error;
      if (reportsRes.error) throw reportsRes.error;

      const settingsMap: Record<string, string> = {};
      (settingsRes.data || []).forEach((s: { id: string; value: string }) => {
        settingsMap[s.id] = s.value;
      });

      set((state) => ({
        products: (productsRes.data as Product[]) || [],
        orders: (ordersRes.data as Order[]) || [],
        orderItems: (orderItemsRes.data as OrderItem[]) || [],
        customers: (customersRes.data as Customer[]) || [],
        salesReports: (reportsRes.data as SalesReport[]) || [],
        aiSettings: {
          ...state.aiSettings,
          apiKey: settingsMap['openrouter_api_key'] || '',
          model: settingsMap['openrouter_model'] || state.aiSettings.model,
        },
        loading: false,
      }));
    } catch (err) {
      set({ loading: false, error: err instanceof Error ? err.message : 'Failed to load data' });
    }
  },

  setLocale: (locale) => set({ locale }),

  login: () => set({ isAuthenticated: true }),
  logout: () => set({ isAuthenticated: false }),

  setAISettings: (settings) =>
    set((state) => {
      const newSettings = { ...state.aiSettings, ...settings };
      const upserts: { id: string; value: string }[] = [];
      if (settings.apiKey !== undefined) upserts.push({ id: 'openrouter_api_key', value: settings.apiKey });
      if (settings.model !== undefined) upserts.push({ id: 'openrouter_model', value: settings.model });
      if (upserts.length > 0) {
        supabase
          .from('settings')
          .upsert(upserts)
          .then(({ error }) => {
            if (error) console.error('Failed to persist AI settings:', error.message);
          });
      }
      return { aiSettings: newSettings };
    }),

  addProduct: async (product) => {
    try {
      const { data, error } = await supabase
        .from('products')
        .insert({
          name: product.name,
          description: product.description,
          sale_price: product.sale_price,
          cost_price: product.cost_price,
          stock_quantity: product.stock_quantity,
          low_stock_threshold: product.low_stock_threshold,
          is_active: product.is_active,
        })
        .select()
        .single();

      if (error) throw error;
      if (data) {
        set((state) => ({ products: [...state.products, data as Product] }));
        return data as Product;
      }
      return null;
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to add product' });
      return null;
    }
  },

  updateProduct: async (id, updates) => {
    try {
      const dbUpdates: Record<string, unknown> = {};
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.description !== undefined) dbUpdates.description = updates.description;
      if (updates.sale_price !== undefined) dbUpdates.sale_price = updates.sale_price;
      if (updates.cost_price !== undefined) dbUpdates.cost_price = updates.cost_price;
      if (updates.stock_quantity !== undefined) dbUpdates.stock_quantity = updates.stock_quantity;
      if (updates.low_stock_threshold !== undefined) dbUpdates.low_stock_threshold = updates.low_stock_threshold;
      if (updates.is_active !== undefined) dbUpdates.is_active = updates.is_active;

      const { error } = await supabase.from('products').update(dbUpdates).eq('id', id);
      if (error) throw error;

      set((state) => ({
        products: state.products.map((p) => (p.id === id ? { ...p, ...updates } : p)),
      }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to update product' });
    }
  },

  removeProduct: async (id) => {
    try {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
      set((state) => ({ products: state.products.filter((p) => p.id !== id) }));
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to delete product' });
    }
  },

  restockProduct: async (id, qty, newCostPerUnit) => {
    const product = get().products.find((p) => p.id === id);
    if (!product) return;

    const currentStock = product.stock_quantity;
    const currentCost = product.cost_price;
    const totalNewStock = currentStock + qty;
    const wacCost =
      totalNewStock > 0
        ? (currentStock * currentCost + qty * newCostPerUnit) / totalNewStock
        : newCostPerUnit;

    await get().updateProduct(id, {
      stock_quantity: totalNewStock,
      cost_price: Math.round(wacCost),
    });
  },

  updateOrderStatus: async (id, status) => {
    try {
      const { error } = await supabase.from('orders').update({ status }).eq('id', id);
      if (error) throw error;
      set((state) => ({
        orders: state.orders.map((o) => (o.id === id ? { ...o, status } : o)),
      }));

      if (status === 'delivered') {
        const order = get().orders.find((o) => o.id === id);
        if (order) {
          const reportDate = order.created_at.slice(0, 10);
          await get().generateEodReport(reportDate);
        }
      }
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to update order status' });
    }
  },

  generateEodReport: async (date) => {
    try {
      const reportDate = date || new Date().toISOString().slice(0, 10);

      const { data: existing } = await supabase
        .from('sales_reports')
        .select('id')
        .eq('report_date', reportDate)
        .maybeSingle();
      if (existing) return null;

      const allOrders = get().orders;
      const allItems = get().orderItems;
      const dayOrders = allOrders.filter(
        (o) => o.status === 'delivered' && o.created_at.slice(0, 10) === reportDate
      );
      const dayOrderIds = new Set(dayOrders.map((o) => o.id));
      const dayItems = allItems.filter((i) => dayOrderIds.has(i.order_id));

      const totalSales = dayOrders.reduce((s, o) => s + Number(o.total_amount), 0);
      const totalProfit = dayItems.reduce(
        (s, i) => s + (Number(i.unit_price) - Number(i.unit_cost)) * i.quantity,
        0
      );

      const raw = {
        order_count: dayOrders.length,
        item_count: dayItems.reduce((s, i) => s + i.quantity, 0),
        aov: dayOrders.length ? totalSales / dayOrders.length : 0,
        margin: totalSales > 0 ? (totalProfit / totalSales) * 100 : 0,
      };

      const { data, error } = await supabase
        .from('sales_reports')
        .insert({
          report_date: reportDate,
          total_sales: totalSales,
          total_profit: totalProfit,
          raw_transactional_data: raw,
          report_type: 'daily',
        })
        .select()
        .single();

      if (error) throw error;
      if (data) {
        set((state) => ({
          salesReports: [data as SalesReport, ...state.salesReports].sort(
            (a, b) => b.report_date.localeCompare(a.report_date)
          ),
        }));
        return data as SalesReport;
      }
      return null;
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to generate report' });
      return null;
    }
  },

  addSystemLog: (log) =>
    set((state) => ({
      systemLogs: [
        { ...log, id: crypto.randomUUID(), timestamp: new Date().toISOString() },
        ...state.systemLogs,
      ],
    })),

  addChatMessage: (msg) =>
    set((state) => ({
      chatMessages: [
        ...state.chatMessages,
        { ...msg, id: crypto.randomUUID(), timestamp: new Date().toISOString() },
      ],
    })),

  clearChat: () => set({ chatMessages: [] }),

  addNotification: (message, type) =>
    set((state) => ({
      notifications: [
        ...state.notifications,
        { id: crypto.randomUUID(), message, type },
      ],
    })),

  dismissNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    })),
}));

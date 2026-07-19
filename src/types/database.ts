export interface Customer {
  id: number;
  telegram_chat_id: string | null;
  name: string;
  phone: string | null;
  address: string | null;
  created_at: string;
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  sale_price: number;
  cost_price: number;
  stock_quantity: number;
  low_stock_threshold: number;
  is_active: boolean;
  created_at: string;
}

export interface Order {
  id: number;
  customer_id: number | null;
  total_amount: number;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  created_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  unit_cost: number;
  created_at: string;
}

export interface SalesReport {
  id: number;
  report_date: string;
  total_sales: number;
  total_profit: number;
  raw_transactional_data: Record<string, unknown> | null;
  report_type: 'daily' | 'weekly' | 'monthly';
  created_at: string;
}

export interface SystemLog {
  id: string;
  timestamp: string;
  type: 'info' | 'warning' | 'error' | 'success';
  message: string;
  source: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
}

export interface AISettings {
  apiKey: string;
  model: string;
  autoRestock: boolean;
}

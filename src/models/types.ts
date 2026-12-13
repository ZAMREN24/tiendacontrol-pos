export type UserRole = 'gerente' | 'cajero';

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  created_at: string;
}

export type ProductStatus = 'bueno' | 'por_danar' | 'danado';

export interface Product {
  id: string;
  barcode: string | null;
  name: string;
  category: string;
  cost_price: number;
  sale_price: number;
  stock_quantity: number;
  min_stock: number;
  expiration_date: string | null;
  status: ProductStatus;
  updated_at: string;
}

export interface ProductInput {
  barcode: string;
  name: string;
  category: string;
  cost_price: number;
  sale_price: number;
  stock_quantity: number;
  min_stock: number;
  expiration_date: string | null;
  status?: ProductStatus;
}

export type CashRegisterStatus = 'abierta' | 'cerrada';

export interface CashRegister {
  id: string;
  cashier_id: string;
  opened_at: string;
  closed_at: string | null;
  initial_cash: number;
  expected_cash: number;
  counted_cash: number | null;
  difference: number | null;
  status: CashRegisterStatus;
  profiles?: {
    full_name: string;
    role: UserRole;
  } | null;
}

export type PaymentMethod = 'efectivo' | 'transferencia' | 'tarjeta';

export interface Sale {
  id: string;
  cash_register_id: string;
  cashier_id: string;
  total_amount: number;
  payment_method: PaymentMethod;
  created_at: string;
  sale_items?: SaleItem[];
  profiles?: {
    full_name: string;
  } | null;
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  products?: {
    name: string;
    barcode: string | null;
  } | null;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type AppView = 'pos' | 'dashboard' | 'inventory' | 'cash_audit';

export type InventoryFilter = 'todos' | 'bueno' | 'por_danar' | 'danado' | 'agotados';

export interface TrafficLightInfo {
  status: ProductStatus;
  label: string;
  daysRemaining: number | null;
  reason: string;
}

export interface CashRegisterBreakdown {
  initialCash: number;
  cashSales: number;
  transferSales: number;
  cardSales: number;
  totalSales: number;
  expectedCash: number;
  salesCount: number;
}

export interface DailySalesPoint {
  dateKey: string;
  label: string;
  total: number;
  count: number;
}

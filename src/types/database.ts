export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      organizations: { Row: Organization; Insert: Omit<Organization, "id" | "created_at">; Update: Partial<Organization> };
      memberships: { Row: Membership; Insert: Omit<Membership, "id" | "created_at">; Update: Partial<Membership> };
      products: { Row: Product; Insert: Omit<Product, "id" | "created_at" | "updated_at">; Update: Partial<Product> };
      customers: { Row: Customer; Insert: Omit<Customer, "id" | "created_at" | "updated_at">; Update: Partial<Customer> };
      suppliers: { Row: Supplier; Insert: Omit<Supplier, "id" | "created_at" | "updated_at">; Update: Partial<Supplier> };
      orders: { Row: Order; Insert: Omit<Order, "id" | "created_at" | "updated_at">; Update: Partial<Order> };
      order_items: { Row: OrderItem; Insert: Omit<OrderItem, "id" | "created_at">; Update: Partial<OrderItem> };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: { member_role: "owner" | "admin" | "staff"; order_status: "draft" | "pending" | "processing" | "ready" | "delivered" | "cancelled" };
    CompositeTypes: Record<string, never>;
  };
}

export interface Organization { id: string; name: string; currency: string; revenue_target: number; logo_url: string | null; created_at: string }
export interface Membership { id: string; organization_id: string; user_id: string; role: "owner" | "admin" | "staff"; created_at: string }
interface BaseRecord { id: string; organization_id: string; created_at: string; updated_at: string }
export interface Product extends BaseRecord { name: string; sku: string | null; category: string | null; description: string | null; price: number; cost: number; stock_quantity: number; low_stock_threshold: number; supplier_id: string | null; active: boolean }
export interface Customer extends BaseRecord { name: string; email: string | null; phone: string | null; address: string | null; notes: string | null }
export interface Supplier extends BaseRecord { name: string; contact_name: string | null; email: string | null; phone: string | null; category: string | null; notes: string | null }
export interface Order extends BaseRecord { order_number: string; customer_id: string; status: Database["public"]["Enums"]["order_status"]; order_date: string; due_date: string | null; subtotal: number; discount: number; total: number; notes: string | null }
export interface OrderItem { id: string; order_id: string; product_id: string | null; description: string; quantity: number; unit_price: number; line_total: number; created_at: string }

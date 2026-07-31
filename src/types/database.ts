export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      organizations: { Row: Organization; Insert: Omit<Organization, "id" | "created_at">; Update: Partial<Organization>; Relationships: [] };
      memberships: { Row: Membership; Insert: Omit<Membership, "id" | "created_at">; Update: Partial<Membership>; Relationships: [] };
      products: { Row: Product; Insert: Omit<Product, "id" | "created_at" | "updated_at" | "total_stock_value">; Update: Partial<Omit<Product, "total_stock_value">>; Relationships: [] };
      customers: { Row: Customer; Insert: Omit<Customer, "id" | "created_at" | "updated_at">; Update: Partial<Customer>; Relationships: [] };
      suppliers: { Row: Supplier; Insert: Omit<Supplier, "id" | "created_at" | "updated_at">; Update: Partial<Supplier>; Relationships: [] };
      orders: { Row: Order; Insert: Omit<Order, "id" | "created_at" | "updated_at">; Update: Partial<Order>; Relationships: [] };
      order_items: { Row: OrderItem; Insert: Omit<OrderItem, "id" | "created_at">; Update: Partial<OrderItem>; Relationships: [] };
      expenses: { Row: Expense; Insert: Omit<Expense, "id" | "created_at" | "updated_at">; Update: Partial<Expense>; Relationships: [] };
      equipment: { Row: Equipment; Insert: Omit<Equipment, "id" | "created_at" | "updated_at">; Update: Partial<Equipment>; Relationships: [] };
      todos: { Row: Todo; Insert: Omit<Todo, "id" | "created_at" | "updated_at">; Update: Partial<Todo>; Relationships: [] };
    };
    Views: Record<string, never>;
    Functions: { ensure_workspace: { Args: Record<string, never>; Returns: string }; renumber_invoices: { Args: { org_id: string }; Returns: undefined }; delete_and_renumber_invoice: { Args: { p_invoice_id: string }; Returns: { id: string; order_number: string }[] } };
    Enums: { member_role: "owner" | "admin" | "staff"; order_status: "draft" | "pending" | "processing" | "ready" | "delivered" | "cancelled" };
    CompositeTypes: Record<string, never>;
  };
}

export interface Organization { id: string; name: string; commercial_registration: string; currency: string; revenue_target: number; logo_url: string | null; address: string | null; email: string | null; phone: string | null; tax_rate: number; expense_categories: Json; units: Json; employees: Json; created_at: string }
export interface Membership { id: string; organization_id: string; user_id: string; role: "owner" | "admin" | "staff"; created_at: string }
interface BaseRecord { id: string; organization_id: string; created_at: string; updated_at: string }
export type ProductCategory = "Tools" | "Machines" | "Minerals" | "Weighing Scales" | "Plastic" | "Beeds" | "Gemstones";
export interface Product extends BaseRecord { name: string; sku: string | null; category: ProductCategory; image_url: string | null; description: string | null; price: number; cost: number; stock_quantity: number; total_stock_value: number; low_stock_threshold: number; supplier_id: string | null; active: boolean }
export interface Customer extends BaseRecord { name: string; email: string | null; phone: string | null; address: string | null; vat_rate: number; status: "Active" | "Inactive"; notes: string | null }
export interface Supplier extends BaseRecord { name: string; location: string | null; contact_name: string | null; email: string | null; phone: string | null; rating: number | null; category: string | null; notes: string | null }
export interface Order extends BaseRecord { order_number: string; customer_id: string; status: Database["public"]["Enums"]["order_status"]; order_date: string; due_date: string | null; subtotal: number; discount: number; total: number; amount_paid: number; balance_due: number; payment_method: "Cash" | "BenefitPay" | "Cheque"; notes: string | null }
export interface OrderItem { id: string; order_id: string; product_id: string | null; description: string; quantity: number; unit_price: number; discount: number; line_total: number; created_at: string }
export interface Expense extends BaseRecord { name: string; amount: number; notes: string | null }
export interface Equipment extends BaseRecord { supplier_id: string | null; item: string; purchase_date: string; condition: "New" | "Excellent" | "Good" | "Fair" | "Poor"; quantity_owned: number; cost: number; notes: string | null }
export interface Todo extends BaseRecord { title: string; assignee: string; deadline: string; progress: "Not started" | "In progress" | "Completed" | "On hold"; notes: string | null }

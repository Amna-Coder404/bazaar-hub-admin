import type { Money } from "../../types";

export type OrderStatus =
    | "pending"
    | "confirmed"
    | "processing"
    | "shipped"
    | "delivered"
    | "cancelled";

export type PaymentStatus =
    | "unpaid"
    | "pending"
    | "paid"
    | "failed"
    | "refunded";

export interface OrderItem {
    id?: string;
    product_id?: string;
    product_name: string;
    sku?: string | null;
    quantity: number;
    unit_price: Money;
    line_total: Money;
    size?: string | null;
    color?: string | null;
    category?: string | null;
    category_name?: string | null;
}

export interface Order {
    id: string;
    order_number: string;
    customer_id: string;
    customer_name: string | null;
    customer_email: string;
    customer_note?: string | null;

    status: OrderStatus;
    payment_method: string;
    payment_status: PaymentStatus;

    subtotal: Money;
    shipping_fee: Money;
    discount_amount: Money;
    total: Money;

    shipping_name: string;
    shipping_phone: string;
    shipping_address: string;
    shipping_city: string;

    item_count?: number;
    total_quantity?: number;

    items: OrderItem[];

    created_at: string;
    updated_at: string;
}

export interface DashboardStats {
    total_orders: number;
    pending_orders: number;
    confirmed_orders: number;
    processing_orders: number;
    shipped_orders: number;
    delivered_orders: number;
    cancelled_orders: number;
    today_orders: number;
    total_revenue: Money;
    total_products: number;
    total_customers: number;
    low_stock_variants: number;

    categories: {
        id: string;
        name: string;
        order_count: number;
        items_sold: number;
        sales: Money;
    }[];
}

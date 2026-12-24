import type { Money } from "../../types";

export interface InventoryItem {
    id: string;
    sku: string;
    size: string | null;
    color: string | null;
    stock_quantity: number;
    is_active: boolean;
    price_override: Money | null;
    product_id: string;
    product_name: string;
    product_status: string;
    category_name: string;
}

export interface InventorySummary {
    total_variants: number;
    out_of_stock: number;
    low_stock: number;
    total_units: number;
}

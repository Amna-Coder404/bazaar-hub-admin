import type { Money } from "../../types";

export type ProductStatus = "draft" | "active" | "archived";

export interface ProductVariant {
    id?: string;
    sku: string;
    size: string | null;
    color: string | null;
    price_override: Money | null;
    stock_quantity: number;
    is_active: boolean;
}

export interface ProductImage {
    id?: string;
    image_url: string;
    alt_text: string | null;
    sort_order?: number;
    is_primary: boolean;
}

export interface ProductListItem {
    id: string;
    name: string;
    slug: string;
    price: Money;
    compare_at_price: Money | null;
    status: ProductStatus;
    is_featured: boolean;
    category_id: string;
    category_name: string;
    image_url: string | null;
    variant_count: number;
    total_stock: number;
    created_at: string;
}

export interface ProductDetail {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    price: Money;
    compare_at_price: Money | null;
    status: ProductStatus;
    is_featured: boolean;
    category_id: string;
    category_name: string;
    variants: ProductVariant[];
    images: ProductImage[];
}

export interface ProductInput {
    name: string;
    category_id: string;
    description: string | null;
    price: number;
    compare_at_price: number | null;
    status: ProductStatus;
    is_featured: boolean;
    variants: ProductVariant[];
    images: ProductImage[];
}

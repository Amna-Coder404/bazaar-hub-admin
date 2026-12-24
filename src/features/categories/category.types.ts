export interface Category {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    parent_id: string | null;
    parent_name: string | null;
    image_url: string | null;
    is_active: boolean;
    product_count: number;
    created_at: string;
    updated_at: string;
}

export interface CategoryInput {
    name: string;
    description: string | null;
    parent_id: string | null;
    image_url: string | null;
    is_active: boolean;
}

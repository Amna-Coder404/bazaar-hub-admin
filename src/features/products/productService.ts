import type { Api } from "../../services/api";
import type { ApiItem, ApiList } from "../../types";
import type {
    ProductDetail,
    ProductInput,
    ProductListItem,
} from "./product.types";

export interface ProductFilters {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    category_id?: string;
}

export function listProducts(api: Api, filters: ProductFilters = {}) {
    return api<ApiList<ProductListItem>>("/admin/products", {
        query: { ...filters },
    });
}

export async function getProduct(api: Api, id: string) {
    const result = await api<ApiItem<ProductDetail>>(`/admin/products/${id}`);
    return result.data;
}

export function createProduct(api: Api, input: ProductInput) {
    return api<ApiItem<ProductDetail>>("/admin/products", {
        method: "POST",
        body: input,
    });
}

export function updateProduct(api: Api, id: string, input: ProductInput) {
    return api<ApiItem<ProductDetail>>(`/admin/products/${id}`, {
        method: "PUT",
        body: input,
    });
}

export function deleteProduct(api: Api, id: string) {
    return api<{ success: boolean; message: string }>(
        `/admin/products/${id}`,
        { method: "DELETE" }
    );
}

import type { Api } from "../../services/api";
import type { ApiItem } from "../../types";
import type { Category, CategoryInput } from "./category.types";

export async function listCategories(api: Api) {
    const result = await api<{ success: boolean; data: Category[] }>(
        "/admin/categories"
    );
    return result.data;
}

export function createCategory(api: Api, input: CategoryInput) {
    return api<ApiItem<Category>>("/admin/categories", {
        method: "POST",
        body: input,
    });
}

export function updateCategory(api: Api, id: string, input: CategoryInput) {
    return api<ApiItem<Category>>(`/admin/categories/${id}`, {
        method: "PUT",
        body: input,
    });
}

export function deleteCategory(api: Api, id: string) {
    return api<{ success: boolean; message: string }>(
        `/admin/categories/${id}`,
        { method: "DELETE" }
    );
}

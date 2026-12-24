import type { Api } from "../../services/api";
import type { ApiItem, ApiList } from "../../types";
import type { InventoryItem, InventorySummary } from "./inventory.types";

export interface InventoryFilters {
    page?: number;
    limit?: number;
    search?: string;
    stock?: "all" | "low" | "out";
}

export type InventoryResponse = ApiList<InventoryItem> & {
    summary: InventorySummary;
};

export function listInventory(api: Api, filters: InventoryFilters = {}) {
    return api<InventoryResponse>("/admin/inventory", {
        query: { ...filters },
    });
}

export function updateStock(api: Api, variantId: string, stock_quantity: number) {
    return api<ApiItem<Pick<InventoryItem, "id" | "stock_quantity">>>(
        `/admin/inventory/${variantId}`,
        { method: "PATCH", body: { stock_quantity } }
    );
}

import type { Api } from "./api";
import type { ApiItem, ApiList } from "../types";
import type {
    DashboardStats,
    Order,
    OrderStatus,
    PaymentStatus,
} from "../features/orders/order.types";

export interface OrderFilters {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    from?: string;
    to?: string;
}

export async function getDashboard(api: Api) {
    const result = await api<ApiItem<DashboardStats>>("/admin/orders/dashboard");
    return result.data;
}

export function getOrders(api: Api, filters: OrderFilters = {}) {
    return api<ApiList<Order>>("/admin/orders", {
        query: { ...filters },
    });
}

export async function getOrder(api: Api, id: string) {
    const result = await api<ApiItem<Order>>(`/admin/orders/${id}`);
    return result.data;
}

export function updateOrderStatus(api: Api, id: string, status: OrderStatus) {
    return api<ApiItem<Pick<Order, "id" | "status">>>(
        `/admin/orders/${id}/status`,
        { method: "PATCH", body: { status } }
    );
}

export function updatePaymentStatus(
    api: Api,
    id: string,
    payment_status: PaymentStatus
) {
    return api<ApiItem<Pick<Order, "id" | "payment_status">>>(
        `/admin/orders/${id}/payment`,
        { method: "PATCH", body: { payment_status } }
    );
}

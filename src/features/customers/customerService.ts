import type { Api } from "../../services/api";
import type { ApiList } from "../../types";
import type { Customer } from "./customer.types";

export interface CustomerFilters {
    page?: number;
    limit?: number;
    search?: string;
}

export function listCustomers(api: Api, filters: CustomerFilters = {}) {
    return api<ApiList<Customer>>("/admin/customers", {
        query: { ...filters },
    });
}

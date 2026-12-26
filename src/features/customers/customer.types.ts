import type { Money } from "../../types";

export interface Customer {
    id: string;
    full_name: string | null;
    email: string;
    phone: string | null;
    address: string | null;
    city: string | null;
    order_count: number;
    total_spent: Money;
    last_order_at: string | null;
    created_at: string;
}

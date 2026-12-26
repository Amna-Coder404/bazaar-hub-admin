import { sql } from "../config/database.js";

export async function listCustomers({ search = null, limit = 20, offset = 0 } = {}) {
    const [customers, [count]] = await Promise.all([
        sql`
            SELECT
                u.id, u.full_name, u.email, u.created_at,
                cp.phone, cp.address, cp.city,
                COALESCE(o.order_count, 0)::int AS order_count,
                COALESCE(o.total_spent, 0) AS total_spent,
                o.last_order_at
            FROM users u
            LEFT JOIN customer_profiles cp ON cp.user_id = u.id
            LEFT JOIN (
                SELECT
                    customer_id,
                    COUNT(*) FILTER (WHERE status <> 'cancelled') AS order_count,
                    SUM(total) FILTER (WHERE payment_status = 'paid') AS total_spent,
                    MAX(created_at) AS last_order_at
                FROM orders
                GROUP BY customer_id
            ) o ON o.customer_id = u.id
            WHERE
                u.role = 'customer'
                AND (
                    ${search}::text IS NULL
                    OR u.email ILIKE ${search}::text
                    OR u.full_name ILIKE ${search}::text
                    OR cp.phone ILIKE ${search}::text
                )
            ORDER BY u.created_at DESC
            LIMIT ${limit}
            OFFSET ${offset}
        `,
        sql`
            SELECT COUNT(*)::int AS total
            FROM users u
            LEFT JOIN customer_profiles cp ON cp.user_id = u.id
            WHERE
                u.role = 'customer'
                AND (
                    ${search}::text IS NULL
                    OR u.email ILIKE ${search}::text
                    OR u.full_name ILIKE ${search}::text
                    OR cp.phone ILIKE ${search}::text
                )
        `,
    ]);

    return { customers, total: count.total };
}

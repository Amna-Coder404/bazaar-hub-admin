import { sql, LOW_STOCK_THRESHOLD } from "../config/database.js";

export const ORDER_STATUSES = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
];

export const PAYMENT_STATUSES = ["unpaid", "pending", "paid", "failed", "refunded"];

export async function getDashboardStats() {
    const [[stats], [today], [catalogue], categories] = await Promise.all([
        sql`
            SELECT
                COUNT(*)::int AS total_orders,
                COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_orders,
                COUNT(*) FILTER (WHERE status = 'confirmed')::int AS confirmed_orders,
                COUNT(*) FILTER (WHERE status = 'processing')::int AS processing_orders,
                COUNT(*) FILTER (WHERE status = 'shipped')::int AS shipped_orders,
                COUNT(*) FILTER (WHERE status = 'delivered')::int AS delivered_orders,
                COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled_orders,
                COALESCE(SUM(total) FILTER (WHERE payment_status = 'paid'), 0) AS total_revenue
            FROM orders
        `,
        sql`
            SELECT COUNT(*)::int AS today_orders
            FROM orders
            WHERE (created_at AT TIME ZONE 'Asia/Karachi')::date
                = (NOW() AT TIME ZONE 'Asia/Karachi')::date
        `,
        sql`
            SELECT
                (SELECT COUNT(*)::int FROM products WHERE status <> 'archived') AS total_products,
                (SELECT COUNT(*)::int FROM users WHERE role = 'customer') AS total_customers,
                (
                    SELECT COUNT(*)::int
                    FROM product_variants v
                    INNER JOIN products p ON p.id = v.product_id
                    WHERE v.is_active
                      AND p.status <> 'archived'
                      AND v.stock_quantity <= ${LOW_STOCK_THRESHOLD}
                ) AS low_stock_variants
        `,
        sql`
            SELECT
                c.id,
                c.name,
                COUNT(DISTINCT o.id)::int AS order_count,
                COALESCE(SUM(oi.quantity), 0)::int AS items_sold,
                COALESCE(SUM(oi.line_total), 0) AS sales
            FROM order_items oi
            INNER JOIN orders o ON o.id = oi.order_id
            INNER JOIN products p ON p.id = oi.product_id
            INNER JOIN categories c ON c.id = p.category_id
            WHERE o.status <> 'cancelled'
            GROUP BY c.id, c.name
            ORDER BY items_sold DESC
            LIMIT 8
        `,
    ]);

    return { ...stats, ...today, ...catalogue, categories };
}

export async function getOrders({
    status = null,
    search = null,
    from = null,
    to = null,
    limit = 20,
    offset = 0,
} = {}) {
    const [orders, [count]] = await Promise.all([
        sql`
            SELECT
                o.id,
                o.order_number,
                o.customer_id,
                o.status,
                o.payment_method,
                o.payment_status,
                o.subtotal,
                o.shipping_fee,
                o.discount_amount,
                o.total,
                o.shipping_name,
                o.shipping_phone,
                o.shipping_address,
                o.shipping_city,
                o.created_at,
                o.updated_at,
                u.full_name AS customer_name,
                u.email AS customer_email,
                COUNT(oi.id)::int AS item_count,
                COALESCE(SUM(oi.quantity), 0)::int AS total_quantity,
                COALESCE(
                    JSON_AGG(
                        JSONB_BUILD_OBJECT(
                            'id', oi.id,
                            'product_name', oi.product_name,
                            'quantity', oi.quantity,
                            'unit_price', oi.unit_price,
                            'line_total', oi.line_total,
                            'size', oi.size,
                            'color', oi.color
                        )
                    ) FILTER (WHERE oi.id IS NOT NULL),
                    '[]'::json
                ) AS items
            FROM orders o
            INNER JOIN users u ON u.id = o.customer_id
            LEFT JOIN order_items oi ON oi.order_id = o.id
            WHERE
                (${status}::text IS NULL OR o.status = ${status}::text)
                AND (
                    ${search}::text IS NULL
                    OR o.order_number ILIKE ${search}::text
                    OR o.shipping_name ILIKE ${search}::text
                    OR o.shipping_phone ILIKE ${search}::text
                    OR u.email ILIKE ${search}::text
                )
                AND (${from}::date IS NULL OR o.created_at >= ${from}::date)
                AND (${to}::date IS NULL OR o.created_at < ${to}::date + INTERVAL '1 day')
            GROUP BY o.id, u.id
            ORDER BY o.created_at DESC
            LIMIT ${limit}
            OFFSET ${offset}
        `,
        sql`
            SELECT COUNT(*)::int AS total
            FROM orders o
            INNER JOIN users u ON u.id = o.customer_id
            WHERE
                (${status}::text IS NULL OR o.status = ${status}::text)
                AND (
                    ${search}::text IS NULL
                    OR o.order_number ILIKE ${search}::text
                    OR o.shipping_name ILIKE ${search}::text
                    OR o.shipping_phone ILIKE ${search}::text
                    OR u.email ILIKE ${search}::text
                )
                AND (${from}::date IS NULL OR o.created_at >= ${from}::date)
                AND (${to}::date IS NULL OR o.created_at < ${to}::date + INTERVAL '1 day')
        `,
    ]);

    return { orders, total: count.total };
}

export async function getOrderById(id) {
    const [order] = await sql`
        SELECT
            o.*,
            u.full_name AS customer_name,
            u.email AS customer_email,
            COALESCE(
                JSON_AGG(
                    JSONB_BUILD_OBJECT(
                        'id', oi.id,
                        'product_id', oi.product_id,
                        'product_name', oi.product_name,
                        'sku', oi.sku,
                        'size', oi.size,
                        'color', oi.color,
                        'unit_price', oi.unit_price,
                        'quantity', oi.quantity,
                        'line_total', oi.line_total
                    )
                ) FILTER (WHERE oi.id IS NOT NULL),
                '[]'::json
            ) AS items
        FROM orders o
        INNER JOIN users u ON u.id = o.customer_id
        LEFT JOIN order_items oi ON oi.order_id = o.id
        WHERE o.id = ${id}
        GROUP BY o.id, u.id
        LIMIT 1
    `;

    return order || null;
}

export async function updateOrderStatus(id, status) {
    const [order] = await sql`
        UPDATE orders
        SET status = ${status}, updated_at = NOW()
        WHERE id = ${id}
        RETURNING id, order_number, status, updated_at
    `;

    return order || null;
}

export async function updatePaymentStatus(id, paymentStatus) {
    const [order] = await sql`
        UPDATE orders
        SET payment_status = ${paymentStatus}, updated_at = NOW()
        WHERE id = ${id}
        RETURNING id, order_number, payment_status, updated_at
    `;

    return order || null;
}

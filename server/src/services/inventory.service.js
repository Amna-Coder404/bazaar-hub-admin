import { sql, LOW_STOCK_THRESHOLD } from "../config/database.js";

export async function listInventory({
    search = null,
    stock = "all",
    limit = 20,
    offset = 0,
} = {}) {
    const [items, [count], [summary]] = await Promise.all([
        sql`
            SELECT
                v.id, v.sku, v.size, v.color, v.stock_quantity, v.is_active, v.price_override,
                p.id AS product_id, p.name AS product_name, p.status AS product_status,
                c.name AS category_name
            FROM product_variants v
            INNER JOIN products p ON p.id = v.product_id
            INNER JOIN categories c ON c.id = p.category_id
            WHERE
                (${search}::text IS NULL OR p.name ILIKE ${search}::text OR v.sku ILIKE ${search}::text)
                AND (
                    ${stock}::text = 'all'
                    OR (${stock}::text = 'out' AND v.stock_quantity = 0)
                    OR (${stock}::text = 'low' AND v.stock_quantity BETWEEN 1 AND ${LOW_STOCK_THRESHOLD}::int)
                )
            ORDER BY v.stock_quantity ASC, p.name ASC, v.sku ASC
            LIMIT ${limit}
            OFFSET ${offset}
        `,
        sql`
            SELECT COUNT(*)::int AS total
            FROM product_variants v
            INNER JOIN products p ON p.id = v.product_id
            WHERE
                (${search}::text IS NULL OR p.name ILIKE ${search}::text OR v.sku ILIKE ${search}::text)
                AND (
                    ${stock}::text = 'all'
                    OR (${stock}::text = 'out' AND v.stock_quantity = 0)
                    OR (${stock}::text = 'low' AND v.stock_quantity BETWEEN 1 AND ${LOW_STOCK_THRESHOLD}::int)
                )
        `,
        sql`
            SELECT
                COUNT(*)::int AS total_variants,
                COALESCE(SUM(v.stock_quantity), 0)::int AS total_units,
                COUNT(*) FILTER (WHERE v.stock_quantity = 0)::int AS out_of_stock,
                COUNT(*) FILTER (
                    WHERE v.stock_quantity BETWEEN 1 AND ${LOW_STOCK_THRESHOLD}::int
                )::int AS low_stock
            FROM product_variants v
            INNER JOIN products p ON p.id = v.product_id
            WHERE v.is_active AND p.status <> 'archived'
        `,
    ]);

    return { items, total: count.total, summary };
}

export async function updateStock(variantId, stockQuantity) {
    const [variant] = await sql`
        UPDATE product_variants
        SET stock_quantity = ${stockQuantity}, updated_at = NOW()
        WHERE id = ${variantId}
        RETURNING id, sku, stock_quantity
    `;

    return variant || null;
}

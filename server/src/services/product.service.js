import { randomUUID } from "node:crypto";

import { sql } from "../config/database.js";
import { HttpError, randomSuffix, slugify } from "../utils/http.js";

export const PRODUCT_STATUSES = ["draft", "active", "archived"];

export async function listProducts({
    search = null,
    status = null,
    categoryId = null,
    limit = 20,
    offset = 0,
} = {}) {
    const [products, [count]] = await Promise.all([
        sql`
            SELECT
                p.id, p.name, p.slug, p.price, p.compare_at_price, p.status,
                p.is_featured, p.category_id, p.created_at,
                c.name AS category_name,
                (
                    SELECT pi.image_url FROM product_images pi
                    WHERE pi.product_id = p.id
                    ORDER BY pi.is_primary DESC, pi.sort_order ASC, pi.created_at ASC
                    LIMIT 1
                ) AS image_url,
                (SELECT COUNT(*)::int FROM product_variants v WHERE v.product_id = p.id) AS variant_count,
                (
                    SELECT COALESCE(SUM(v.stock_quantity), 0)::int
                    FROM product_variants v WHERE v.product_id = p.id
                ) AS total_stock
            FROM products p
            INNER JOIN categories c ON c.id = p.category_id
            WHERE
                (${status}::text IS NULL OR p.status = ${status}::text)
                AND (${categoryId}::uuid IS NULL OR c.id = ${categoryId}::uuid OR c.parent_id = ${categoryId}::uuid)
                AND (${search}::text IS NULL OR p.name ILIKE ${search}::text)
            ORDER BY p.created_at DESC
            LIMIT ${limit}
            OFFSET ${offset}
        `,
        sql`
            SELECT COUNT(*)::int AS total
            FROM products p
            INNER JOIN categories c ON c.id = p.category_id
            WHERE
                (${status}::text IS NULL OR p.status = ${status}::text)
                AND (${categoryId}::uuid IS NULL OR c.id = ${categoryId}::uuid OR c.parent_id = ${categoryId}::uuid)
                AND (${search}::text IS NULL OR p.name ILIKE ${search}::text)
        `,
    ]);

    return { products, total: count.total };
}

export async function getProductById(id) {
    const [[product], variants, images] = await Promise.all([
        sql`
            SELECT
                p.id, p.name, p.slug, p.description, p.price, p.compare_at_price,
                p.status, p.is_featured, p.category_id, c.name AS category_name
            FROM products p
            INNER JOIN categories c ON c.id = p.category_id
            WHERE p.id = ${id}
        `,
        sql`
            SELECT id, sku, size, color, price_override, stock_quantity, is_active
            FROM product_variants
            WHERE product_id = ${id}
            ORDER BY created_at ASC, sku ASC
        `,
        sql`
            SELECT id, image_url, alt_text, sort_order, is_primary
            FROM product_images
            WHERE product_id = ${id}
            ORDER BY is_primary DESC, sort_order ASC, created_at ASC
        `,
    ]);

    if (!product) return null;

    return { ...product, variants, images };
}

async function uniqueSlug(name) {
    const base = slugify(name);
    let candidate = base;

    for (let attempt = 0; attempt < 6; attempt += 1) {
        const [existing] = await sql`SELECT 1 FROM products WHERE slug = ${candidate} LIMIT 1`;

        if (!existing) return candidate;

        candidate = `${base}-${randomSuffix()}`;
    }

    return `${base}-${randomUUID().slice(0, 8)}`;
}

async function assertCategoryExists(categoryId) {
    const [category] = await sql`SELECT id FROM categories WHERE id = ${categoryId}`;

    if (!category) throw new HttpError(400, "The selected category does not exist.");
}

function imageQueries(productId, images) {
    return images.map(
        (image, index) => sql`
            INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_primary)
            VALUES (${productId}, ${image.image_url}, ${image.alt_text}, ${index}, ${index === 0})
        `
    );
}

function variantInsert(productId, variant) {
    return sql`
        INSERT INTO product_variants
            (product_id, sku, size, color, price_override, stock_quantity, is_active)
        VALUES
            (${productId}, ${variant.sku}, ${variant.size}, ${variant.color},
             ${variant.price_override}, ${variant.stock_quantity}, ${variant.is_active})
    `;
}

export async function createProduct(input) {
    await assertCategoryExists(input.category_id);

    const id = randomUUID();
    const slug = await uniqueSlug(input.name);

    await sql.transaction([
        sql`
            INSERT INTO products
                (id, category_id, name, slug, description, price, compare_at_price, status, is_featured)
            VALUES
                (${id}, ${input.category_id}, ${input.name}, ${slug}, ${input.description},
                 ${input.price}, ${input.compare_at_price}, ${input.status}, ${input.is_featured})
        `,
        ...imageQueries(id, input.images),
        ...input.variants.map((variant) => variantInsert(id, variant)),
    ]);

    return getProductById(id);
}

export async function updateProduct(id, input) {
    const [existing] = await sql`SELECT id FROM products WHERE id = ${id}`;

    if (!existing) return null;

    await assertCategoryExists(input.category_id);

    const keepIds = input.variants.filter((variant) => variant.id).map((variant) => variant.id);

    if (keepIds.length > 0) {
        const owned = await sql`
            SELECT id FROM product_variants
            WHERE product_id = ${id} AND id = ANY(${keepIds}::uuid[])
        `;

        if (owned.length !== new Set(keepIds).size) {
            throw new HttpError(400, "One of the variants does not belong to this product.");
        }
    }

    const queries = [
        sql`
            UPDATE products
            SET
                category_id = ${input.category_id},
                name = ${input.name},
                description = ${input.description},
                price = ${input.price},
                compare_at_price = ${input.compare_at_price},
                status = ${input.status},
                is_featured = ${input.is_featured},
                updated_at = NOW()
            WHERE id = ${id}
        `,
        sql`DELETE FROM product_images WHERE product_id = ${id}`,
        ...imageQueries(id, input.images),
        // Variants that were removed in the form are deleted (order history keeps its snapshot).
        sql`
            DELETE FROM product_variants
            WHERE product_id = ${id} AND id <> ALL(${keepIds}::uuid[])
        `,
    ];

    for (const variant of input.variants) {
        if (variant.id) {
            queries.push(sql`
                UPDATE product_variants
                SET
                    sku = ${variant.sku},
                    size = ${variant.size},
                    color = ${variant.color},
                    price_override = ${variant.price_override},
                    stock_quantity = ${variant.stock_quantity},
                    is_active = ${variant.is_active},
                    updated_at = NOW()
                WHERE id = ${variant.id} AND product_id = ${id}
            `);
        } else {
            queries.push(variantInsert(id, variant));
        }
    }

    await sql.transaction(queries);

    return getProductById(id);
}

export async function deleteProduct(id) {
    const [usage] = await sql`
        SELECT COUNT(*)::int AS orders FROM order_items WHERE product_id = ${id}
    `;

    if (usage.orders > 0) {
        throw new HttpError(
            409,
            "This product appears in existing orders and cannot be deleted. Archive it instead."
        );
    }

    const [deleted] = await sql`DELETE FROM products WHERE id = ${id} RETURNING id`;

    return Boolean(deleted);
}

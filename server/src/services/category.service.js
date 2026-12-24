import { randomUUID } from "node:crypto";

import { sql } from "../config/database.js";
import { HttpError, randomSuffix, slugify } from "../utils/http.js";

export async function listCategories() {
    // Main categories first, each followed by its sub-categories.
    return sql`
        SELECT
            c.id, c.name, c.slug, c.description, c.parent_id, c.image_url,
            c.is_active, c.created_at, c.updated_at,
            p.name AS parent_name,
            (SELECT COUNT(*)::int FROM products pr WHERE pr.category_id = c.id) AS product_count
        FROM categories c
        LEFT JOIN categories p ON p.id = c.parent_id
        ORDER BY COALESCE(p.name, c.name), (c.parent_id IS NOT NULL), c.name
    `;
}

async function getCategory(id) {
    const [category] = await sql`
        SELECT
            c.id, c.name, c.slug, c.description, c.parent_id, c.image_url,
            c.is_active, c.created_at, c.updated_at,
            p.name AS parent_name,
            (SELECT COUNT(*)::int FROM products pr WHERE pr.category_id = c.id) AS product_count
        FROM categories c
        LEFT JOIN categories p ON p.id = c.parent_id
        WHERE c.id = ${id}
    `;

    return category || null;
}

async function uniqueSlug(name) {
    const base = slugify(name);
    let candidate = base;

    for (let attempt = 0; attempt < 6; attempt += 1) {
        const [existing] = await sql`SELECT 1 FROM categories WHERE slug = ${candidate} LIMIT 1`;

        if (!existing) return candidate;

        candidate = `${base}-${randomSuffix()}`;
    }

    return `${base}-${randomUUID().slice(0, 8)}`;
}

async function assertParentAllowed(parentId, categoryId = null) {
    if (!parentId) return;

    if (parentId === categoryId) {
        throw new HttpError(400, "A category cannot be its own parent.");
    }

    const [parent] = await sql`SELECT id FROM categories WHERE id = ${parentId}`;

    if (!parent) throw new HttpError(400, "The selected parent category does not exist.");

    if (categoryId) {
        // The parent must not be one of this category's own descendants.
        const [cycle] = await sql`
            WITH RECURSIVE descendants AS (
                SELECT id FROM categories WHERE id = ${categoryId}::uuid
                UNION
                SELECT c.id FROM categories c
                INNER JOIN descendants d ON c.parent_id = d.id
            )
            SELECT 1 AS found FROM descendants WHERE id = ${parentId}::uuid
        `;

        if (cycle) {
            throw new HttpError(400, "A category cannot be moved under one of its own sub-categories.");
        }
    }
}

export async function createCategory(input) {
    await assertParentAllowed(input.parent_id);

    const slug = await uniqueSlug(input.name);

    const [created] = await sql`
        INSERT INTO categories (name, slug, description, parent_id, image_url, is_active)
        VALUES (${input.name}, ${slug}, ${input.description}, ${input.parent_id}, ${input.image_url}, ${input.is_active})
        RETURNING id
    `;

    return getCategory(created.id);
}

export async function updateCategory(id, input) {
    await assertParentAllowed(input.parent_id, id);

    const [updated] = await sql`
        UPDATE categories
        SET
            name = ${input.name},
            description = ${input.description},
            parent_id = ${input.parent_id},
            image_url = ${input.image_url},
            is_active = ${input.is_active},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING id
    `;

    return updated ? getCategory(updated.id) : null;
}

export async function deleteCategory(id) {
    const [usage] = await sql`
        SELECT
            (SELECT COUNT(*)::int FROM products WHERE category_id = ${id}) AS products,
            (SELECT COUNT(*)::int FROM categories WHERE parent_id = ${id}) AS children
    `;

    if (usage.products > 0) {
        throw new HttpError(
            409,
            `This category has ${usage.products} product(s). Move or delete them first.`
        );
    }

    if (usage.children > 0) {
        throw new HttpError(
            409,
            `This category has ${usage.children} sub-categor${usage.children === 1 ? "y" : "ies"}. Delete or move them first.`
        );
    }

    const [deleted] = await sql`DELETE FROM categories WHERE id = ${id} RETURNING id`;

    return Boolean(deleted);
}

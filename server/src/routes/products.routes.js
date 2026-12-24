import { Router } from "express";

import {
    PRODUCT_STATUSES,
    createProduct,
    deleteProduct,
    getProductById,
    listProducts,
    updateProduct,
} from "../services/product.service.js";
import {
    HttpError,
    cleanText,
    likePattern,
    paginationMeta,
    parseBoolean,
    parseMoney,
    parsePagination,
    parseStock,
    parseUrl,
    requireText,
    requireUuid,
} from "../utils/http.js";

const router = Router();

function parseProductInput(body = {}) {
    const status = body.status ?? "draft";

    if (!PRODUCT_STATUSES.includes(status)) {
        throw new HttpError(400, "Invalid product status.");
    }

    const price = parseMoney(body.price, "Price");
    const compareAt = parseMoney(body.compare_at_price, "Compare-at price", { required: false });

    if (compareAt !== null && compareAt <= price) {
        throw new HttpError(400, "Compare-at price must be higher than the price.");
    }

    const rawVariants = Array.isArray(body.variants) ? body.variants : [];
    const rawImages = Array.isArray(body.images) ? body.images : [];

    if (rawVariants.length > 100) throw new HttpError(400, "A product can have at most 100 variants.");
    if (rawImages.length > 20) throw new HttpError(400, "A product can have at most 20 images.");

    const seenSkus = new Set();

    const variants = rawVariants.map((variant) => {
        const sku = requireText(variant?.sku, 100, "SKU").toUpperCase();

        if (seenSkus.has(sku)) throw new HttpError(400, `SKU "${sku}" is used more than once.`);
        seenSkus.add(sku);

        return {
            id: variant?.id ? requireUuid(variant.id, "variant id") : null,
            sku,
            size: cleanText(variant?.size, 50, "Size"),
            color: cleanText(variant?.color, 80, "Colour"),
            price_override: parseMoney(variant?.price_override, "Price override", { required: false }),
            stock_quantity: parseStock(variant?.stock_quantity),
            is_active: parseBoolean(variant?.is_active, true),
        };
    });

    if (status === "active" && variants.length === 0) {
        throw new HttpError(400, "Add at least one variant before making a product active.");
    }

    const images = rawImages
        .map((image) => ({
            image_url: parseUrl(image?.image_url, "Image URL"),
            alt_text: cleanText(image?.alt_text, 200, "Alt text"),
        }))
        .filter((image) => image.image_url);

    return {
        name: requireText(body.name, 200, "Product name"),
        category_id: requireUuid(body.category_id, "category"),
        description: cleanText(body.description, 10000, "Description"),
        price,
        compare_at_price: compareAt,
        status,
        is_featured: parseBoolean(body.is_featured, false),
        variants,
        images,
    };
}

router.get("/", async (req, res) => {
    const { status, category_id: categoryId, search } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    if (status && status !== "all" && !PRODUCT_STATUSES.includes(status)) {
        throw new HttpError(400, "Invalid product status.");
    }

    const result = await listProducts({
        search: likePattern(search),
        status: !status || status === "all" ? null : status,
        categoryId: categoryId ? requireUuid(categoryId, "category") : null,
        limit,
        offset,
    });

    res.json({
        success: true,
        data: result.products,
        pagination: paginationMeta(result.total, page, limit),
    });
});

router.get("/:id", async (req, res) => {
    const product = await getProductById(requireUuid(req.params.id, "product id"));

    if (!product) throw new HttpError(404, "Product not found.");

    res.json({ success: true, data: product });
});

router.post("/", async (req, res) => {
    const product = await createProduct(parseProductInput(req.body));

    res.status(201).json({
        success: true,
        message: "Product created successfully.",
        data: product,
    });
});

router.put("/:id", async (req, res) => {
    const product = await updateProduct(
        requireUuid(req.params.id, "product id"),
        parseProductInput(req.body)
    );

    if (!product) throw new HttpError(404, "Product not found.");

    res.json({
        success: true,
        message: "Product updated successfully.",
        data: product,
    });
});

router.delete("/:id", async (req, res) => {
    const deleted = await deleteProduct(requireUuid(req.params.id, "product id"));

    if (!deleted) throw new HttpError(404, "Product not found.");

    res.json({ success: true, message: "Product deleted successfully." });
});

export default router;

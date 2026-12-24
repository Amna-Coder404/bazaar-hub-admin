import { Router } from "express";

import { listInventory, updateStock } from "../services/inventory.service.js";
import {
    HttpError,
    likePattern,
    paginationMeta,
    parsePagination,
    parseStock,
    requireUuid,
} from "../utils/http.js";

const router = Router();

const STOCK_FILTERS = ["all", "low", "out"];

router.get("/", async (req, res) => {
    const { search, stock = "all" } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    if (!STOCK_FILTERS.includes(stock)) {
        throw new HttpError(400, "Invalid stock filter.");
    }

    const result = await listInventory({
        search: likePattern(search),
        stock,
        limit,
        offset,
    });

    res.json({
        success: true,
        data: result.items,
        pagination: paginationMeta(result.total, page, limit),
        summary: result.summary,
    });
});

router.patch("/:id", async (req, res) => {
    const variantId = requireUuid(req.params.id, "variant id");
    const stockQuantity = parseStock(req.body?.stock_quantity);

    const variant = await updateStock(variantId, stockQuantity);

    if (!variant) throw new HttpError(404, "Variant not found.");

    res.json({
        success: true,
        message: "Stock updated successfully.",
        data: variant,
    });
});

export default router;

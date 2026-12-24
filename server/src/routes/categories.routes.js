import { Router } from "express";

import {
    createCategory,
    deleteCategory,
    listCategories,
    updateCategory,
} from "../services/category.service.js";
import {
    HttpError,
    cleanText,
    parseBoolean,
    parseUrl,
    requireText,
    requireUuid,
} from "../utils/http.js";

const router = Router();

function parseCategoryInput(body = {}) {
    const parentId = body.parent_id ? requireUuid(body.parent_id, "parent category") : null;

    return {
        name: requireText(body.name, 100, "Category name"),
        description: cleanText(body.description, 1000, "Description"),
        parent_id: parentId,
        image_url: parseUrl(body.image_url, "Image URL"),
        is_active: parseBoolean(body.is_active, true),
    };
}

router.get("/", async (_req, res) => {
    res.json({ success: true, data: await listCategories() });
});

router.post("/", async (req, res) => {
    const category = await createCategory(parseCategoryInput(req.body));

    res.status(201).json({
        success: true,
        message: "Category created successfully.",
        data: category,
    });
});

router.put("/:id", async (req, res) => {
    const category = await updateCategory(
        requireUuid(req.params.id, "category id"),
        parseCategoryInput(req.body)
    );

    if (!category) throw new HttpError(404, "Category not found.");

    res.json({
        success: true,
        message: "Category updated successfully.",
        data: category,
    });
});

router.delete("/:id", async (req, res) => {
    const deleted = await deleteCategory(requireUuid(req.params.id, "category id"));

    if (!deleted) throw new HttpError(404, "Category not found.");

    res.json({ success: true, message: "Category deleted successfully." });
});

export default router;

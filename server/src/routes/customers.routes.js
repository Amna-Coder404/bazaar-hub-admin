import { Router } from "express";

import { listCustomers } from "../services/customer.service.js";
import { likePattern, paginationMeta, parsePagination } from "../utils/http.js";

const router = Router();

router.get("/", async (req, res) => {
    const { page, limit, offset } = parsePagination(req.query);

    const result = await listCustomers({
        search: likePattern(req.query.search),
        limit,
        offset,
    });

    res.json({
        success: true,
        data: result.customers,
        pagination: paginationMeta(result.total, page, limit),
    });
});

export default router;

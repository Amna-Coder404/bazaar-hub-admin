import { Router } from "express";

import { sql } from "../config/database.js";
import { HttpError } from "../utils/http.js";

const router = Router();

router.get("/delivery", async (_req, res) => {
    const [settings] = await sql`
        SELECT delivery_fee, free_delivery_over FROM store_settings WHERE id = 1
    `;

    res.json({ success: true, data: settings ?? { delivery_fee: 0, free_delivery_over: 0 } });
});

router.put("/delivery", async (req, res) => {
    const fee = Number(req.body?.delivery_fee);
    const freeOver = Number(req.body?.free_delivery_over);

    if (![fee, freeOver].every((value) => Number.isFinite(value) && value >= 0)) {
        throw new HttpError(400, "Enter amounts of 0 or more.");
    }

    const [settings] = await sql`
        INSERT INTO store_settings (id, delivery_fee, free_delivery_over)
        VALUES (1, ${fee}, ${freeOver})
        ON CONFLICT (id) DO UPDATE
        SET delivery_fee = ${fee}, free_delivery_over = ${freeOver}
        RETURNING delivery_fee, free_delivery_over
    `;

    res.json({ success: true, data: settings });
});

export default router;

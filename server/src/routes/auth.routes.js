
import { Router } from "express";

import { authenticate } from "../middleware/authenticate.js";
import { authorizeAdmin } from "../middleware/authorize.js";

const router = Router();

router.get("/me", authenticate, authorizeAdmin, (req, res) => {
    return res.status(200).json({
        success: true,
        user: req.adminUser,
    });
});

export default router;

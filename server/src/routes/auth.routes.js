import { Router } from "express";

import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

// Used by the admin site to confirm the signed-in user is an administrator.
router.get("/me", authenticate, authorize("admin"), (req, res) => {
    res.json({
        success: true,
        data: req.user,
    });
});

export default router;

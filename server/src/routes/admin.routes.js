import { Router } from "express";

import ordersRoutes from "./orders.routes.js";
import categoriesRoutes from "./categories.routes.js";
import productsRoutes from "./products.routes.js";
import inventoryRoutes from "./inventory.routes.js";
import customersRoutes from "./customers.routes.js";
import uploadsRoutes from "./uploads.routes.js";
import settingsRoutes from "./settings.routes.js";

// Mounted at /api/admin behind authenticate + authorize("admin").
const router = Router();

router.use("/orders", ordersRoutes);
router.use("/categories", categoriesRoutes);
router.use("/products", productsRoutes);
router.use("/inventory", inventoryRoutes);
router.use("/customers", customersRoutes);
router.use("/uploads", uploadsRoutes);
router.use("/settings", settingsRoutes);

export default router;

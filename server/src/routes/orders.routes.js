import { Router } from "express";

import {
    getDashboardStats,
    getOrders,
    getOrderById,
    updateOrderStatus,
    updatePaymentStatus,
    ORDER_STATUSES,
    PAYMENT_STATUSES,
} from "../services/order.service.js";
import {
    HttpError,
    likePattern,
    paginationMeta,
    parseDateOnly,
    parsePagination,
    requireUuid,
} from "../utils/http.js";

const router = Router();

router.get("/dashboard", async (_req, res) => {
    const data = await getDashboardStats();

    res.json({ success: true, data });
});

router.get("/", async (req, res) => {
    const { status, search, from, to } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    if (status && status !== "all" && !ORDER_STATUSES.includes(status)) {
        throw new HttpError(400, "Invalid order status.");
    }

    const result = await getOrders({
        status: !status || status === "all" ? null : status,
        search: likePattern(search),
        from: parseDateOnly(from, "From date"),
        to: parseDateOnly(to, "To date"),
        limit,
        offset,
    });

    res.json({
        success: true,
        data: result.orders,
        pagination: paginationMeta(result.total, page, limit),
    });
});

router.get("/:id", async (req, res) => {
    const order = await getOrderById(requireUuid(req.params.id, "order id"));

    if (!order) throw new HttpError(404, "Order not found.");

    res.json({ success: true, data: order });
});

router.patch("/:id/status", async (req, res) => {
    const { status } = req.body ?? {};

    if (!ORDER_STATUSES.includes(status)) {
        throw new HttpError(400, "Invalid order status.");
    }

    const order = await updateOrderStatus(requireUuid(req.params.id, "order id"), status);

    if (!order) throw new HttpError(404, "Order not found.");

    res.json({
        success: true,
        message: "Order status updated successfully.",
        data: order,
    });
});

router.patch("/:id/payment", async (req, res) => {
    const { payment_status: paymentStatus } = req.body ?? {};

    if (!PAYMENT_STATUSES.includes(paymentStatus)) {
        throw new HttpError(400, "Invalid payment status.");
    }

    const order = await updatePaymentStatus(
        requireUuid(req.params.id, "order id"),
        paymentStatus
    );

    if (!order) throw new HttpError(404, "Order not found.");

    res.json({
        success: true,
        message: "Payment status updated successfully.",
        data: order,
    });
});

export default router;

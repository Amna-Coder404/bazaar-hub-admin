export const PAGE_SIZE = 15;
export const LOW_STOCK_THRESHOLD = 5;

export const ORDER_STATUS_OPTIONS = [
    { value: "pending", label: "Pending", color: "yellow" },
    { value: "confirmed", label: "Confirmed", color: "blue" },
    { value: "processing", label: "Processing", color: "indigo" },
    { value: "shipped", label: "Shipped", color: "cyan" },
    { value: "delivered", label: "Delivered", color: "green" },
    { value: "cancelled", label: "Cancelled", color: "red" },
] as const;

export const PAYMENT_STATUS_OPTIONS = [
    { value: "unpaid", label: "Unpaid", color: "gray" },
    { value: "pending", label: "Pending", color: "yellow" },
    { value: "paid", label: "Paid", color: "green" },
    { value: "failed", label: "Failed", color: "red" },
    { value: "refunded", label: "Refunded", color: "grape" },
] as const;

export const PRODUCT_STATUS_OPTIONS = [
    { value: "draft", label: "Draft", color: "gray" },
    { value: "active", label: "Active", color: "green" },
    { value: "archived", label: "Archived", color: "orange" },
] as const;

export function optionMeta(
    options: readonly { value: string; label: string; color: string }[],
    value: string
) {
    return (
        options.find((option) => option.value === value) ?? {
            value,
            label: value,
            color: "gray",
        }
    );
}

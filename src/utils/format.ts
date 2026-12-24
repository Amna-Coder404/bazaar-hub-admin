export function formatMoney(value: string | number | null | undefined) {
    return `Rs. ${Number(value || 0).toLocaleString("en-PK", {
        maximumFractionDigits: 2,
    })}`;
}

export function formatDate(value: string | null | undefined) {
    if (!value) return "-";

    return new Date(value).toLocaleString("en-PK", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Karachi",
    });
}

export function formatShortDate(value: string | null | undefined) {
    if (!value) return "-";

    return new Date(value).toLocaleDateString("en-PK", {
        dateStyle: "medium",
        timeZone: "Asia/Karachi",
    });
}

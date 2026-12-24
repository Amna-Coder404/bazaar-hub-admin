import { Badge } from "@mantine/core";

import { optionMeta } from "../../utils/constants";

interface StatusBadgeProps {
    value: string;
    options: readonly { value: string; label: string; color: string }[];
}

export default function StatusBadge({ value, options }: StatusBadgeProps) {
    const meta = optionMeta(options, value);

    return (
        <Badge color={meta.color} variant="light" radius="sm">
            {meta.label}
        </Badge>
    );
}

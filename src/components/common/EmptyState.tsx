import { Center, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";

interface EmptyStateProps {
    title: string;
    description?: string;
    icon?: ReactNode;
    action?: ReactNode;
}

export default function EmptyState({
    title,
    description,
    icon,
    action,
}: EmptyStateProps) {
    return (
        <Center py={48}>
            <Stack align="center" gap={6} maw={360}>
                {icon}
                <Text fw={600}>{title}</Text>
                {description && (
                    <Text size="sm" c="dimmed" ta="center">
                        {description}
                    </Text>
                )}
                {action}
            </Stack>
        </Center>
    );
}

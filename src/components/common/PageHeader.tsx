import { Group, Stack, Text, Title } from "@mantine/core";
import type { ReactNode } from "react";

interface PageHeaderProps {
    title: string;
    description?: string;
    actions?: ReactNode;
}

export default function PageHeader({
    title,
    description,
    actions,
}: PageHeaderProps) {
    return (
        <Group justify="space-between" align="flex-start" mb="lg" wrap="wrap">
            <Stack gap={2}>
                <Title order={2}>{title}</Title>
                {description && (
                    <Text c="dimmed" size="sm">
                        {description}
                    </Text>
                )}
            </Stack>

            {actions}
        </Group>
    );
}

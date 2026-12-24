import { Group, Pagination, Text } from "@mantine/core";

import type { Pagination as PaginationInfo } from "../../types";

interface ListFooterProps {
    pagination: PaginationInfo;
    onPageChange: (page: number) => void;
}

export default function ListFooter({
    pagination,
    onPageChange,
}: ListFooterProps) {
    if (pagination.total === 0) return null;

    const start = (pagination.page - 1) * pagination.limit + 1;
    const end = Math.min(pagination.page * pagination.limit, pagination.total);

    return (
        <Group justify="space-between" mt="md" wrap="wrap">
            <Text size="sm" c="dimmed">
                Showing {start}-{end} of {pagination.total}
            </Text>

            {pagination.totalPages > 1 && (
                <Pagination
                    value={pagination.page}
                    total={pagination.totalPages}
                    onChange={onPageChange}
                    color="dark"
                    size="sm"
                />
            )}
        </Group>
    );
}

import { useQuery } from "@tanstack/react-query";
import {
    Alert,
    Card,
    Group,
    Paper,
    Progress,
    SimpleGrid,
    Skeleton,
    Stack,
    Table,
    Text,
} from "@mantine/core";
import { Link } from "react-router-dom";

import PageHeader from "../../components/common/PageHeader";
import StatusBadge from "../../components/common/StatusBadge";
import EmptyState from "../../components/common/EmptyState";
import { useApi } from "../../hooks/useApi";
import { errorMessage } from "../../services/api";
import { getDashboard, getOrders } from "../../services/orderService";
import { ORDER_STATUS_OPTIONS } from "../../utils/constants";
import { formatDate, formatMoney } from "../../utils/format";

interface StatCardProps {
    label: string;
    value: string | number;
    description: string;
    loading: boolean;
    to?: string;
    warn?: boolean;
}

function StatCard({ label, value, description, loading, to, warn }: StatCardProps) {
    const content = (
        <Card withBorder padding="lg" radius="md" h="100%">
            <Text size="sm" c="dimmed">
                {label}
            </Text>

            {loading ? (
                <Skeleton height={32} width="60%" my={10} />
            ) : (
                <Text fz={28} fw={700} my={6} c={warn ? "red.7" : undefined}>
                    {value}
                </Text>
            )}

            <Text size="xs" c="dimmed">
                {description}
            </Text>
        </Card>
    );

    return to ? (
        <Link to={to} style={{ textDecoration: "none", color: "inherit" }}>
            {content}
        </Link>
    ) : (
        content
    );
}

export default function DashboardPage() {
    const api = useApi();

    const stats = useQuery({
        queryKey: ["dashboard"],
        queryFn: () => getDashboard(api),
    });

    const recent = useQuery({
        queryKey: ["orders", "recent"],
        queryFn: () => getOrders(api, { page: 1, limit: 6 }),
    });

    const data = stats.data;
    const loading = stats.isLoading;

    const cards: StatCardProps[] = [
        {
            label: "Total orders",
            value: data?.total_orders ?? 0,
            description: "All orders",
            loading,
            to: "/orders",
        },
        {
            label: "Today's orders",
            value: data?.today_orders ?? 0,
            description: "Orders received today",
            loading,
        },
        {
            label: "Pending orders",
            value: data?.pending_orders ?? 0,
            description: "Waiting for confirmation",
            loading,
            to: "/orders",
        },
        {
            label: "Processing",
            value: data?.processing_orders ?? 0,
            description: "Currently being prepared",
            loading,
        },
        {
            label: "Delivered",
            value: data?.delivered_orders ?? 0,
            description: "Successfully delivered",
            loading,
        },
        {
            label: "Total revenue",
            value: formatMoney(data?.total_revenue),
            description: "Paid orders only",
            loading,
        },
        {
            label: "Products",
            value: data?.total_products ?? 0,
            description: "Active and draft products",
            loading,
            to: "/products",
        },
        {
            label: "Low stock",
            value: data?.low_stock_variants ?? 0,
            description: "Variants running low or out of stock",
            loading,
            to: "/inventory",
            warn: (data?.low_stock_variants ?? 0) > 0,
        },
    ];

    const maxSold = Math.max(
        ...(data?.categories.map((category) => category.items_sold) ?? [0]),
        1
    );

    return (
        <>
            <PageHeader
                title="Dashboard"
                description="Overview of your Bazaar Hub store."
            />

            {stats.isError && (
                <Alert color="red" mb="md" title="Unable to load dashboard">
                    {errorMessage(stats.error)}
                </Alert>
            )}

            <SimpleGrid cols={{ base: 1, xs: 2, md: 3, lg: 4 }} mb="xl">
                {cards.map((card) => (
                    <StatCard key={card.label} {...card} />
                ))}
            </SimpleGrid>

            <SimpleGrid cols={{ base: 1, lg: 3 }} spacing="lg">
                <Paper withBorder p="lg" radius="md">
                    <Text fw={600} mb="md">
                        Sales by category
                    </Text>

                    {loading ? (
                        <Skeleton height={120} />
                    ) : !data || data.categories.length === 0 ? (
                        <Text size="sm" c="dimmed">
                            No category sales available yet.
                        </Text>
                    ) : (
                        <Stack gap="md">
                            {data.categories.map((category) => (
                                <div key={category.id}>
                                    <Group justify="space-between" mb={4} wrap="nowrap">
                                        <Text size="sm" fw={500} truncate>
                                            {category.name}
                                        </Text>
                                        <Text size="xs" c="dimmed" style={{ whiteSpace: "nowrap" }}>
                                            {category.items_sold} items ·{" "}
                                            {formatMoney(category.sales)}
                                        </Text>
                                    </Group>

                                    <Progress
                                        value={(category.items_sold / maxSold) * 100}
                                        color="dark"
                                        size="sm"
                                    />
                                </div>
                            ))}
                        </Stack>
                    )}
                </Paper>

                <Paper withBorder p="lg" radius="md" style={{ gridColumn: "span 2" }}>
                    <Group justify="space-between" mb="md">
                        <Text fw={600}>Recent orders</Text>
                        <Text component={Link} to="/orders" size="sm" c="dimmed">
                            View all
                        </Text>
                    </Group>

                    {recent.isError ? (
                        <Text size="sm" c="red">
                            {errorMessage(recent.error)}
                        </Text>
                    ) : recent.isLoading ? (
                        <Skeleton height={160} />
                    ) : recent.data && recent.data.data.length > 0 ? (
                        <Table.ScrollContainer minWidth={560}>
                            <Table verticalSpacing="sm" highlightOnHover>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>Order</Table.Th>
                                        <Table.Th>Customer</Table.Th>
                                        <Table.Th>Items</Table.Th>
                                        <Table.Th>Total</Table.Th>
                                        <Table.Th>Status</Table.Th>
                                        <Table.Th>Date</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>

                                <Table.Tbody>
                                    {recent.data.data.map((order) => (
                                        <Table.Tr key={order.id}>
                                            <Table.Td fw={500}>{order.order_number}</Table.Td>
                                            <Table.Td>{order.shipping_name}</Table.Td>
                                            <Table.Td>
                                                {order.total_quantity ?? order.item_count ?? 0}
                                            </Table.Td>
                                            <Table.Td>{formatMoney(order.total)}</Table.Td>
                                            <Table.Td>
                                                <StatusBadge
                                                    value={order.status}
                                                    options={ORDER_STATUS_OPTIONS}
                                                />
                                            </Table.Td>
                                            <Table.Td>
                                                <Text size="xs" c="dimmed">
                                                    {formatDate(order.created_at)}
                                                </Text>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </Table.ScrollContainer>
                    ) : (
                        <EmptyState
                            title="No orders yet"
                            description="Orders placed in your store will show up here."
                        />
                    )}
                </Paper>
            </SimpleGrid>
        </>
    );
}

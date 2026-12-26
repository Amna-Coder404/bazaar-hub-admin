import { useState } from "react";
import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import {
    Alert,
    Divider,
    Drawer,
    Grid,
    Group,
    Paper,
    Select,
    Stack,
    Table,
    Text,
    TextInput,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { IconSearch, IconShoppingCartOff } from "@tabler/icons-react";

import PageHeader from "../../components/common/PageHeader";
import StatusBadge from "../../components/common/StatusBadge";
import EmptyState from "../../components/common/EmptyState";
import ListFooter from "../../components/common/ListFooter";
import Loading from "../../components/common/Loading";
import { useApi } from "../../hooks/useApi";
import { notifyError, notifySuccess } from "../../hooks/useNotify";
import { errorMessage } from "../../services/api";
import {
    getOrder,
    getOrders,
    updateOrderStatus,
    updatePaymentStatus,
} from "../../services/orderService";
import {
    ORDER_STATUS_OPTIONS,
    PAGE_SIZE,
    PAYMENT_STATUS_OPTIONS,
} from "../../utils/constants";
import { formatDate, formatMoney } from "../../utils/format";
import type { OrderStatus, PaymentStatus } from "./order.types";

function OrderDetails({ orderId }: { orderId: string }) {
    const api = useApi();
    const queryClient = useQueryClient();

    const order = useQuery({
        queryKey: ["order", orderId],
        queryFn: () => getOrder(api, orderId),
    });

    function refresh() {
        queryClient.invalidateQueries({ queryKey: ["order", orderId] });
        queryClient.invalidateQueries({ queryKey: ["orders"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    }

    const statusMutation = useMutation({
        mutationFn: (status: OrderStatus) => updateOrderStatus(api, orderId, status),
        onSuccess: () => {
            notifySuccess("Order status updated.");
            refresh();
        },
        onError: (error) => notifyError(errorMessage(error)),
    });

    const paymentMutation = useMutation({
        mutationFn: (status: PaymentStatus) =>
            updatePaymentStatus(api, orderId, status),
        onSuccess: () => {
            notifySuccess("Payment status updated.");
            refresh();
        },
        onError: (error) => notifyError(errorMessage(error)),
    });

    if (order.isLoading) return <Loading fullPage={false} message="Loading order..." />;

    if (order.isError || !order.data) {
        return <Alert color="red">{errorMessage(order.error, "Order not found.")}</Alert>;
    }

    const data = order.data;

    return (
        <Stack gap="md">
            <Group justify="space-between">
                <Text fw={700} fz="lg">
                    {data.order_number}
                </Text>
                <StatusBadge value={data.status} options={ORDER_STATUS_OPTIONS} />
            </Group>

            <Text size="sm" c="dimmed">
                Placed {formatDate(data.created_at)}
            </Text>

            <Grid>
                <Grid.Col span={6}>
                    <Select
                        label="Order status"
                        data={ORDER_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))}
                        value={data.status}
                        allowDeselect={false}
                        disabled={statusMutation.isPending || data.payment_status === "refunded"}
                        onChange={(value) => {
                            if (!value || value === data.status) return;

                            const refunds =
                                value === "cancelled" &&
                                data.payment_method === "online" &&
                                data.payment_status !== "refunded";

                            if (refunds && !window.confirm(
                                `Cancel this order and refund ${formatMoney(data.total)} to the customer?`
                            )) return;

                            statusMutation.mutate(value as OrderStatus);
                        }}
                    />
                </Grid.Col>

                <Grid.Col span={6}>
                    <Select
                        label="Payment status"
                        data={PAYMENT_STATUS_OPTIONS.map(({ value, label }) => ({
                            value,
                            label,
                            disabled: value === "refunded",
                        }))}
                        value={data.payment_status}
                        allowDeselect={false}
                        disabled={paymentMutation.isPending || data.payment_method === "online"}
                        description={data.payment_method === "online" ? "Set automatically by Stripe" : undefined}
                        onChange={(value) => {
                            if (value && value !== data.payment_status) {
                                paymentMutation.mutate(value as PaymentStatus);
                            }
                        }}
                    />
                </Grid.Col>
            </Grid>

            <Divider label="Customer & delivery" labelPosition="left" />

            <Stack gap={2}>
                <Text fw={500}>{data.shipping_name}</Text>
                <Text size="sm">{data.shipping_phone}</Text>
                <Text size="sm">
                    {data.shipping_address}, {data.shipping_city}
                </Text>
                <Text size="sm" c="dimmed">
                    Account: {data.customer_name || "-"} · {data.customer_email}
                </Text>
                <Text size="sm" c="dimmed">
                    Payment method: {data.payment_method === "cod" ? "Cash on delivery" : "Online"}
                </Text>
            </Stack>

            {data.customer_note && (
                <Alert color="yellow" title="Customer note">
                    {data.customer_note}
                </Alert>
            )}

            <Divider label="Items" labelPosition="left" />

            <Stack gap="xs">
                {data.items.map((item, index) => (
                    <Group key={item.id ?? index} justify="space-between" wrap="nowrap" align="flex-start">
                        <div>
                            <Text size="sm" fw={500}>
                                {item.product_name}
                            </Text>
                            <Text size="xs" c="dimmed">
                                {[item.size, item.color, item.sku].filter(Boolean).join(" · ") || "-"}
                            </Text>
                            <Text size="xs" c="dimmed">
                                {item.quantity} × {formatMoney(item.unit_price)}
                            </Text>
                        </div>
                        <Text size="sm" fw={500}>
                            {formatMoney(item.line_total)}
                        </Text>
                    </Group>
                ))}
            </Stack>

            <Divider />

            <Stack gap={4}>
                <Group justify="space-between">
                    <Text size="sm" c="dimmed">Subtotal</Text>
                    <Text size="sm">{formatMoney(data.subtotal)}</Text>
                </Group>
                <Group justify="space-between">
                    <Text size="sm" c="dimmed">Shipping</Text>
                    <Text size="sm">{formatMoney(data.shipping_fee)}</Text>
                </Group>
                <Group justify="space-between">
                    <Text size="sm" c="dimmed">Discount</Text>
                    <Text size="sm">- {formatMoney(data.discount_amount)}</Text>
                </Group>
                <Group justify="space-between">
                    <Text fw={700}>Total</Text>
                    <Text fw={700}>{formatMoney(data.total)}</Text>
                </Group>
            </Stack>
        </Stack>
    );
}

export default function OrdersPage() {
    const api = useApi();

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<string>("all");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const [debouncedSearch] = useDebouncedValue(search, 350);

    const orders = useQuery({
        queryKey: ["orders", { page, debouncedSearch, status, from, to }],
        queryFn: () =>
            getOrders(api, {
                page,
                limit: PAGE_SIZE,
                search: debouncedSearch.trim(),
                status,
                from,
                to,
            }),
        placeholderData: keepPreviousData,
    });

    return (
        <>
            <PageHeader title="Orders" description="Review and manage customer orders." />

            <Paper withBorder p="md" radius="md" mb="md">
                <Grid>
                    <Grid.Col span={{ base: 12, md: 4 }}>
                        <TextInput
                            label="Search"
                            placeholder="Order no., name, phone or email"
                            leftSection={<IconSearch size={16} />}
                            value={search}
                            onChange={(e) => {
                                setSearch(e.currentTarget.value);
                                setPage(1);
                            }}
                        />
                    </Grid.Col>

                    <Grid.Col span={{ base: 12, sm: 4, md: 2 }}>
                        <Select
                            label="Status"
                            value={status}
                            allowDeselect={false}
                            data={[
                                { value: "all", label: "All statuses" },
                                ...ORDER_STATUS_OPTIONS.map(({ value, label }) => ({ value, label })),
                            ]}
                            onChange={(value) => {
                                setStatus(value ?? "all");
                                setPage(1);
                            }}
                        />
                    </Grid.Col>

                    <Grid.Col span={{ base: 6, sm: 4, md: 3 }}>
                        <TextInput
                            label="From"
                            type="date"
                            value={from}
                            max={to || undefined}
                            onChange={(e) => {
                                setFrom(e.currentTarget.value);
                                setPage(1);
                            }}
                        />
                    </Grid.Col>

                    <Grid.Col span={{ base: 6, sm: 4, md: 3 }}>
                        <TextInput
                            label="To"
                            type="date"
                            value={to}
                            min={from || undefined}
                            onChange={(e) => {
                                setTo(e.currentTarget.value);
                                setPage(1);
                            }}
                        />
                    </Grid.Col>
                </Grid>
            </Paper>

            {orders.isError && (
                <Alert color="red" mb="md" title="Unable to load orders">
                    {errorMessage(orders.error)}
                </Alert>
            )}

            <Paper withBorder radius="md" p="md">
                {orders.isLoading ? (
                    <Loading fullPage={false} message="Loading orders..." />
                ) : orders.data && orders.data.data.length > 0 ? (
                    <>
                        <Table.ScrollContainer minWidth={820}>
                            <Table verticalSpacing="sm" highlightOnHover>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>Order</Table.Th>
                                        <Table.Th>Customer</Table.Th>
                                        <Table.Th>City</Table.Th>
                                        <Table.Th>Items</Table.Th>
                                        <Table.Th>Total</Table.Th>
                                        <Table.Th>Payment</Table.Th>
                                        <Table.Th>Status</Table.Th>
                                        <Table.Th>Date</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>

                                <Table.Tbody>
                                    {orders.data.data.map((order) => (
                                        <Table.Tr
                                            key={order.id}
                                            onClick={() => setSelectedId(order.id)}
                                            style={{ cursor: "pointer" }}
                                        >
                                            <Table.Td fw={500}>{order.order_number}</Table.Td>
                                            <Table.Td>
                                                <Text size="sm">{order.shipping_name}</Text>
                                                <Text size="xs" c="dimmed">
                                                    {order.shipping_phone}
                                                </Text>
                                                <Text size="xs" c="dimmed">
                                                    {order.customer_email}
                                                </Text>
                                            </Table.Td>
                                            <Table.Td>{order.shipping_city}</Table.Td>
                                            <Table.Td>
                                                {order.total_quantity ?? order.item_count ?? 0}
                                            </Table.Td>
                                            <Table.Td>{formatMoney(order.total)}</Table.Td>
                                            <Table.Td>
                                                <StatusBadge
                                                    value={order.payment_status}
                                                    options={PAYMENT_STATUS_OPTIONS}
                                                />
                                                <Text size="xs" c="dimmed" mt={4}>
                                                    {order.payment_method === "cod" ? "Cash on delivery" : "Online (Stripe)"}
                                                </Text>
                                            </Table.Td>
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

                        <ListFooter pagination={orders.data.pagination} onPageChange={setPage} />
                    </>
                ) : (
                    <EmptyState
                        icon={<IconShoppingCartOff size={32} stroke={1.4} />}
                        title="No orders found"
                        description="Try changing your search or filters."
                    />
                )}
            </Paper>

            <Drawer
                opened={selectedId !== null}
                onClose={() => setSelectedId(null)}
                position="right"
                size="lg"
                title="Order details"
            >
                {selectedId && <OrderDetails orderId={selectedId} />}
            </Drawer>
        </>
    );
}

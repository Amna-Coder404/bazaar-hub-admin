import { useState } from "react";
import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import {
    ActionIcon,
    Alert,
    Badge,
    Card,
    Group,
    NumberInput,
    Paper,
    SegmentedControl,
    SimpleGrid,
    Table,
    Text,
    TextInput,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { IconCheck, IconSearch, IconStack2 } from "@tabler/icons-react";

import PageHeader from "../../components/common/PageHeader";
import EmptyState from "../../components/common/EmptyState";
import ListFooter from "../../components/common/ListFooter";
import Loading from "../../components/common/Loading";
import { useApi } from "../../hooks/useApi";
import { notifyError, notifySuccess } from "../../hooks/useNotify";
import { errorMessage } from "../../services/api";
import { LOW_STOCK_THRESHOLD, PAGE_SIZE } from "../../utils/constants";
import { listInventory, updateStock, type InventoryFilters } from "./inventoryService";
import type { InventoryItem } from "./inventory.types";

function StockRow({ item }: { item: InventoryItem }) {
    const api = useApi();
    const queryClient = useQueryClient();

    const [value, setValue] = useState<number | string>(item.stock_quantity);

    const quantity = typeof value === "number" ? value : Number(value);
    const valid = Number.isInteger(quantity) && quantity >= 0 && value !== "";
    const dirty = valid && quantity !== item.stock_quantity;

    const mutation = useMutation({
        mutationFn: () => updateStock(api, item.id, quantity),
        onSuccess: () => {
            notifySuccess(`Stock updated for ${item.sku}.`);
            queryClient.invalidateQueries({ queryKey: ["inventory"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            queryClient.invalidateQueries({ queryKey: ["products"] });
        },
        onError: (error) => notifyError(errorMessage(error)),
    });

    const stockBadge =
        item.stock_quantity === 0 ? (
            <Badge color="red" variant="light">Out of stock</Badge>
        ) : item.stock_quantity <= LOW_STOCK_THRESHOLD ? (
            <Badge color="orange" variant="light">Low stock</Badge>
        ) : (
            <Badge color="green" variant="light">In stock</Badge>
        );

    return (
        <Table.Tr>
            <Table.Td>
                <Text size="sm" fw={500}>
                    {item.product_name}
                </Text>
                <Text size="xs" c="dimmed">
                    {item.category_name}
                </Text>
            </Table.Td>
            <Table.Td>{item.sku}</Table.Td>
            <Table.Td>{[item.size, item.color].filter(Boolean).join(" / ") || "-"}</Table.Td>
            <Table.Td>{stockBadge}</Table.Td>
            <Table.Td>
                <Group gap={6} wrap="nowrap">
                    <NumberInput
                        value={value}
                        onChange={setValue}
                        min={0}
                        max={1000000}
                        allowDecimal={false}
                        allowNegative={false}
                        w={100}
                        size="xs"
                        aria-label={`Stock for ${item.sku}`}
                        error={value !== "" && !valid}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && dirty) mutation.mutate();
                        }}
                    />
                    <ActionIcon
                        color="dark"
                        variant={dirty ? "filled" : "default"}
                        disabled={!dirty}
                        loading={mutation.isPending}
                        aria-label={`Save stock for ${item.sku}`}
                        onClick={() => mutation.mutate()}
                    >
                        <IconCheck size={16} />
                    </ActionIcon>
                </Group>
            </Table.Td>
        </Table.Tr>
    );
}

export default function InventoryPage() {
    const api = useApi();

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [stock, setStock] = useState<NonNullable<InventoryFilters["stock"]>>("all");
    const [debouncedSearch] = useDebouncedValue(search, 350);

    const inventory = useQuery({
        queryKey: ["inventory", { page, debouncedSearch, stock }],
        queryFn: () =>
            listInventory(api, {
                page,
                limit: PAGE_SIZE,
                search: debouncedSearch.trim(),
                stock,
            }),
        placeholderData: keepPreviousData,
    });

    const summary = inventory.data?.summary;

    return (
        <>
            <PageHeader
                title="Inventory"
                description={`Track and adjust stock for every variant. Low stock means ${LOW_STOCK_THRESHOLD} units or fewer.`}
            />

            <SimpleGrid cols={{ base: 2, md: 4 }} mb="lg">
                <Card withBorder radius="md">
                    <Text size="sm" c="dimmed">Variants</Text>
                    <Text fz={24} fw={700}>{summary?.total_variants ?? "-"}</Text>
                </Card>
                <Card withBorder radius="md">
                    <Text size="sm" c="dimmed">Units in stock</Text>
                    <Text fz={24} fw={700}>{summary?.total_units ?? "-"}</Text>
                </Card>
                <Card withBorder radius="md">
                    <Text size="sm" c="dimmed">Low stock</Text>
                    <Text fz={24} fw={700} c="orange.7">{summary?.low_stock ?? "-"}</Text>
                </Card>
                <Card withBorder radius="md">
                    <Text size="sm" c="dimmed">Out of stock</Text>
                    <Text fz={24} fw={700} c="red.7">{summary?.out_of_stock ?? "-"}</Text>
                </Card>
            </SimpleGrid>

            <Group mb="md" justify="space-between">
                <TextInput
                    placeholder="Search product or SKU"
                    leftSection={<IconSearch size={16} />}
                    value={search}
                    w={{ base: "100%", sm: 320 }}
                    onChange={(e) => {
                        setSearch(e.currentTarget.value);
                        setPage(1);
                    }}
                />

                <SegmentedControl
                    value={stock}
                    onChange={(value) => {
                        setStock(value as typeof stock);
                        setPage(1);
                    }}
                    data={[
                        { value: "all", label: "All" },
                        { value: "low", label: "Low stock" },
                        { value: "out", label: "Out of stock" },
                    ]}
                />
            </Group>

            {inventory.isError && (
                <Alert color="red" mb="md" title="Unable to load inventory">
                    {errorMessage(inventory.error)}
                </Alert>
            )}

            <Paper withBorder radius="md" p="md">
                {inventory.isLoading ? (
                    <Loading fullPage={false} message="Loading inventory..." />
                ) : inventory.data && inventory.data.data.length > 0 ? (
                    <>
                        <Table.ScrollContainer minWidth={720}>
                            <Table verticalSpacing="sm" highlightOnHover>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>Product</Table.Th>
                                        <Table.Th>SKU</Table.Th>
                                        <Table.Th>Variant</Table.Th>
                                        <Table.Th>Status</Table.Th>
                                        <Table.Th>Stock quantity</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>

                                <Table.Tbody>
                                    {inventory.data.data.map((item) => (
                                        <StockRow
                                            key={`${item.id}-${item.stock_quantity}`}
                                            item={item}
                                        />
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </Table.ScrollContainer>

                        <ListFooter pagination={inventory.data.pagination} onPageChange={setPage} />
                    </>
                ) : (
                    <EmptyState
                        icon={<IconStack2 size={32} stroke={1.4} />}
                        title="No inventory found"
                        description="Add product variants to start tracking stock."
                    />
                )}
            </Paper>
        </>
    );
}

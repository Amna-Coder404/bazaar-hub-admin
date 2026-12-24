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
    Avatar,
    Button,
    Drawer,
    Grid,
    Group,
    Paper,
    Select,
    Table,
    Text,
    TextInput,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import {
    IconBox,
    IconPencil,
    IconPlus,
    IconSearch,
    IconStarFilled,
    IconTrash,
} from "@tabler/icons-react";

import PageHeader from "../../components/common/PageHeader";
import StatusBadge from "../../components/common/StatusBadge";
import EmptyState from "../../components/common/EmptyState";
import ListFooter from "../../components/common/ListFooter";
import ConfirmModal from "../../components/common/ConfirmModal";
import Loading from "../../components/common/Loading";
import { useApi } from "../../hooks/useApi";
import { notifyError, notifySuccess } from "../../hooks/useNotify";
import { errorMessage } from "../../services/api";
import { PAGE_SIZE, PRODUCT_STATUS_OPTIONS } from "../../utils/constants";
import { formatMoney } from "../../utils/format";
import { listCategories } from "../categories/categoryService";
import ProductForm from "./ProductForm";
import { deleteProduct, getProduct, listProducts } from "./productService";
import type { ProductListItem } from "./product.types";

type DrawerState = { mode: "closed" } | { mode: "create" } | { mode: "edit"; id: string };

function EditProduct({ id, onClose }: { id: string; onClose: () => void }) {
    const api = useApi();

    const product = useQuery({
        queryKey: ["product", id],
        queryFn: () => getProduct(api, id),
        staleTime: 0,
    });

    const categories = useQuery({
        queryKey: ["categories"],
        queryFn: () => listCategories(api),
    });

    if (product.isLoading || categories.isLoading) {
        return <Loading fullPage={false} message="Loading product..." />;
    }

    if (product.isError || !product.data) {
        return <Alert color="red">{errorMessage(product.error, "Product not found.")}</Alert>;
    }

    return (
        <ProductForm
            key={product.data.id}
            initial={product.data}
            categories={categories.data ?? []}
            onClose={onClose}
        />
    );
}

function CreateProduct({ onClose }: { onClose: () => void }) {
    const api = useApi();

    const categories = useQuery({
        queryKey: ["categories"],
        queryFn: () => listCategories(api),
    });

    if (categories.isLoading) {
        return <Loading fullPage={false} message="Loading..." />;
    }

    return <ProductForm initial={null} categories={categories.data ?? []} onClose={onClose} />;
}

export default function ProductsPage() {
    const api = useApi();
    const queryClient = useQueryClient();

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<string>("all");
    const [categoryId, setCategoryId] = useState<string | null>(null);
    const [drawer, setDrawer] = useState<DrawerState>({ mode: "closed" });
    const [deleting, setDeleting] = useState<ProductListItem | null>(null);

    const [debouncedSearch] = useDebouncedValue(search, 350);

    const categories = useQuery({
        queryKey: ["categories"],
        queryFn: () => listCategories(api),
    });

    const products = useQuery({
        queryKey: ["products", { page, debouncedSearch, status, categoryId }],
        queryFn: () =>
            listProducts(api, {
                page,
                limit: PAGE_SIZE,
                search: debouncedSearch.trim(),
                status,
                category_id: categoryId ?? undefined,
            }),
        placeholderData: keepPreviousData,
    });

    const removeMutation = useMutation({
        mutationFn: (id: string) => deleteProduct(api, id),
        onSuccess: () => {
            notifySuccess("Product deleted.");
            queryClient.invalidateQueries({ queryKey: ["products"] });
            queryClient.invalidateQueries({ queryKey: ["inventory"] });
            queryClient.invalidateQueries({ queryKey: ["categories"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            setDeleting(null);
        },
        onError: (error) => {
            notifyError(errorMessage(error));
            setDeleting(null);
        },
    });

    const closeDrawer = () => setDrawer({ mode: "closed" });

    return (
        <>
            <PageHeader
                title="Products"
                description="Manage your catalogue, prices and variants."
                actions={
                    <Button
                        color="dark"
                        leftSection={<IconPlus size={16} />}
                        onClick={() => setDrawer({ mode: "create" })}
                    >
                        Add product
                    </Button>
                }
            />

            <Paper withBorder p="md" radius="md" mb="md">
                <Grid>
                    <Grid.Col span={{ base: 12, md: 5 }}>
                        <TextInput
                            label="Search"
                            placeholder="Product name"
                            leftSection={<IconSearch size={16} />}
                            value={search}
                            onChange={(e) => {
                                setSearch(e.currentTarget.value);
                                setPage(1);
                            }}
                        />
                    </Grid.Col>

                    <Grid.Col span={{ base: 6, md: 3 }}>
                        <Select
                            label="Status"
                            value={status}
                            allowDeselect={false}
                            data={[
                                { value: "all", label: "All statuses" },
                                ...PRODUCT_STATUS_OPTIONS.map(({ value, label }) => ({ value, label })),
                            ]}
                            onChange={(value) => {
                                setStatus(value ?? "all");
                                setPage(1);
                            }}
                        />
                    </Grid.Col>

                    <Grid.Col span={{ base: 6, md: 4 }}>
                        <Select
                            label="Category"
                            placeholder="All categories"
                            clearable
                            searchable
                            value={categoryId}
                            data={(categories.data ?? []).map((category) => ({
                                value: category.id,
                                label: category.parent_name
                                    ? `${category.parent_name} / ${category.name}`
                                    : category.name,
                            }))}
                            onChange={(value) => {
                                setCategoryId(value);
                                setPage(1);
                            }}
                        />
                    </Grid.Col>
                </Grid>
            </Paper>

            {products.isError && (
                <Alert color="red" mb="md" title="Unable to load products">
                    {errorMessage(products.error)}
                </Alert>
            )}

            <Paper withBorder radius="md" p="md">
                {products.isLoading ? (
                    <Loading fullPage={false} message="Loading products..." />
                ) : products.data && products.data.data.length > 0 ? (
                    <>
                        <Table.ScrollContainer minWidth={820}>
                            <Table verticalSpacing="sm" highlightOnHover>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>Product</Table.Th>
                                        <Table.Th>Category</Table.Th>
                                        <Table.Th>Price</Table.Th>
                                        <Table.Th>Stock</Table.Th>
                                        <Table.Th>Status</Table.Th>
                                        <Table.Th w={90} />
                                    </Table.Tr>
                                </Table.Thead>

                                <Table.Tbody>
                                    {products.data.data.map((product) => (
                                        <Table.Tr key={product.id}>
                                            <Table.Td>
                                                <Group gap="sm" wrap="nowrap">
                                                    <Avatar src={product.image_url} radius="sm" size={40}>
                                                        <IconBox size={18} />
                                                    </Avatar>
                                                    <div>
                                                        <Group gap={4} wrap="nowrap">
                                                            <Text size="sm" fw={500}>
                                                                {product.name}
                                                            </Text>
                                                            {product.is_featured && (
                                                                <IconStarFilled size={12} color="#f59f00" />
                                                            )}
                                                        </Group>
                                                        <Text size="xs" c="dimmed">
                                                            {product.variant_count} variant
                                                            {product.variant_count === 1 ? "" : "s"}
                                                        </Text>
                                                    </div>
                                                </Group>
                                            </Table.Td>
                                            <Table.Td>{product.category_name}</Table.Td>
                                            <Table.Td>
                                                <Text size="sm">{formatMoney(product.price)}</Text>
                                                {product.compare_at_price && (
                                                    <Text size="xs" c="dimmed" td="line-through">
                                                        {formatMoney(product.compare_at_price)}
                                                    </Text>
                                                )}
                                            </Table.Td>
                                            <Table.Td>
                                                <Text size="sm" c={product.total_stock === 0 ? "red" : undefined}>
                                                    {product.total_stock}
                                                </Text>
                                            </Table.Td>
                                            <Table.Td>
                                                <StatusBadge
                                                    value={product.status}
                                                    options={PRODUCT_STATUS_OPTIONS}
                                                />
                                            </Table.Td>
                                            <Table.Td>
                                                <Group gap={4} justify="flex-end" wrap="nowrap">
                                                    <ActionIcon
                                                        variant="subtle"
                                                        color="gray"
                                                        aria-label={`Edit ${product.name}`}
                                                        onClick={() => setDrawer({ mode: "edit", id: product.id })}
                                                    >
                                                        <IconPencil size={16} />
                                                    </ActionIcon>
                                                    <ActionIcon
                                                        variant="subtle"
                                                        color="red"
                                                        aria-label={`Delete ${product.name}`}
                                                        onClick={() => setDeleting(product)}
                                                    >
                                                        <IconTrash size={16} />
                                                    </ActionIcon>
                                                </Group>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </Table.ScrollContainer>

                        <ListFooter pagination={products.data.pagination} onPageChange={setPage} />
                    </>
                ) : (
                    <EmptyState
                        icon={<IconBox size={32} stroke={1.4} />}
                        title="No products found"
                        description="Add your first product or adjust the filters."
                    />
                )}
            </Paper>

            <Drawer
                opened={drawer.mode !== "closed"}
                onClose={closeDrawer}
                position="right"
                size="xl"
                title={drawer.mode === "edit" ? "Edit product" : "New product"}
            >
                {drawer.mode === "create" && <CreateProduct onClose={closeDrawer} />}
                {drawer.mode === "edit" && <EditProduct id={drawer.id} onClose={closeDrawer} />}
            </Drawer>

            <ConfirmModal
                opened={deleting !== null}
                title="Delete product"
                message={`Delete "${deleting?.name}" and all of its variants? Products that already have orders cannot be deleted - archive them instead.`}
                loading={removeMutation.isPending}
                onCancel={() => setDeleting(null)}
                onConfirm={() => deleting && removeMutation.mutate(deleting.id)}
            />
        </>
    );
}

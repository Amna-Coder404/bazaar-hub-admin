import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    ActionIcon,
    Alert,
    Badge,
    Button,
    Group,
    Modal,
    Paper,
    Select,
    Stack,
    Switch,
    Table,
    Text,
    TextInput,
    Textarea,
} from "@mantine/core";
import { IconCategory, IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";

import PageHeader from "../../components/common/PageHeader";
import EmptyState from "../../components/common/EmptyState";
import ConfirmModal from "../../components/common/ConfirmModal";
import Loading from "../../components/common/Loading";
import { useApi } from "../../hooks/useApi";
import { notifyError, notifySuccess } from "../../hooks/useNotify";
import { errorMessage } from "../../services/api";
import {
    createCategory,
    deleteCategory,
    listCategories,
    updateCategory,
} from "./categoryService";
import type { Category, CategoryInput } from "./category.types";

interface FormState {
    name: string;
    description: string;
    parent_id: string | null;
    image_url: string;
    is_active: boolean;
}

const emptyForm: FormState = {
    name: "",
    description: "",
    parent_id: null,
    image_url: "",
    is_active: true,
};

function descendantIds(categories: Category[], rootId: string) {
    const ids = new Set<string>([rootId]);
    let changed = true;

    while (changed) {
        changed = false;

        for (const category of categories) {
            if (category.parent_id && ids.has(category.parent_id) && !ids.has(category.id)) {
                ids.add(category.id);
                changed = true;
            }
        }
    }

    return ids;
}

function CategoryForm({
    categories,
    editing,
    onClose,
}: {
    categories: Category[];
    editing: Category | null;
    onClose: () => void;
}) {
    const api = useApi();
    const queryClient = useQueryClient();

    const [form, setForm] = useState<FormState>(
        editing
            ? {
                  name: editing.name,
                  description: editing.description ?? "",
                  parent_id: editing.parent_id,
                  image_url: editing.image_url ?? "",
                  is_active: editing.is_active,
              }
            : emptyForm
    );
    const [error, setError] = useState("");

    const parentOptions = useMemo(() => {
        const blocked = editing ? descendantIds(categories, editing.id) : new Set<string>();

        return categories
            .filter((category) => !blocked.has(category.id))
            .map((category) => ({
                value: category.id,
                label: category.parent_name
                    ? `${category.parent_name} / ${category.name}`
                    : category.name,
            }));
    }, [categories, editing]);

    const mutation = useMutation({
        mutationFn: (input: CategoryInput) =>
            editing ? updateCategory(api, editing.id, input) : createCategory(api, input),
        onSuccess: () => {
            notifySuccess(editing ? "Category updated." : "Category created.");
            queryClient.invalidateQueries({ queryKey: ["categories"] });
            onClose();
        },
        onError: (err) => setError(errorMessage(err)),
    });

    function submit() {
        setError("");

        if (!form.name.trim()) {
            setError("Category name is required.");
            return;
        }

        mutation.mutate({
            name: form.name.trim(),
            description: form.description.trim() || null,
            parent_id: form.parent_id,
            image_url: form.image_url.trim() || null,
            is_active: form.is_active,
        });
    }

    return (
        <Stack>
            {error && <Alert color="red">{error}</Alert>}

            <TextInput
                label="Name"
                value={form.name}
                maxLength={100}
                onChange={(e) => setForm({ ...form, name: e.currentTarget.value })}
                required
                data-autofocus
            />

            <Select
                label="Parent category"
                description="Leave empty for a main category"
                placeholder="None (main category)"
                data={parentOptions}
                value={form.parent_id}
                onChange={(value) => setForm({ ...form, parent_id: value })}
                clearable
                searchable
            />

            <Textarea
                label="Description"
                value={form.description}
                autosize
                minRows={2}
                maxRows={5}
                onChange={(e) => setForm({ ...form, description: e.currentTarget.value })}
            />

            <TextInput
                label="Image URL"
                placeholder="https://..."
                value={form.image_url}
                onChange={(e) => setForm({ ...form, image_url: e.currentTarget.value })}
            />

            <Switch
                label="Active (visible in the store)"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.currentTarget.checked })}
            />

            <Group justify="flex-end" mt="sm">
                <Button variant="default" onClick={onClose} disabled={mutation.isPending}>
                    Cancel
                </Button>
                <Button color="dark" onClick={submit} loading={mutation.isPending}>
                    {editing ? "Save changes" : "Create category"}
                </Button>
            </Group>
        </Stack>
    );
}

export default function CategoriesPage() {
    const api = useApi();
    const queryClient = useQueryClient();

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Category | null>(null);
    const [deleting, setDeleting] = useState<Category | null>(null);

    const categories = useQuery({
        queryKey: ["categories"],
        queryFn: () => listCategories(api),
    });

    const removeMutation = useMutation({
        mutationFn: (id: string) => deleteCategory(api, id),
        onSuccess: () => {
            notifySuccess("Category deleted.");
            queryClient.invalidateQueries({ queryKey: ["categories"] });
            setDeleting(null);
        },
        onError: (err) => {
            notifyError(errorMessage(err));
            setDeleting(null);
        },
    });

    function openCreate() {
        setEditing(null);
        setFormOpen(true);
    }

    function openEdit(category: Category) {
        setEditing(category);
        setFormOpen(true);
    }

    const rows = categories.data ?? [];

    return (
        <>
            <PageHeader
                title="Categories"
                description="Organise products into main and sub categories."
                actions={
                    <Button color="dark" leftSection={<IconPlus size={16} />} onClick={openCreate}>
                        Add category
                    </Button>
                }
            />

            {categories.isError && (
                <Alert color="red" mb="md" title="Unable to load categories">
                    {errorMessage(categories.error)}
                </Alert>
            )}

            <Paper withBorder radius="md" p="md">
                {categories.isLoading ? (
                    <Loading fullPage={false} message="Loading categories..." />
                ) : rows.length === 0 ? (
                    <EmptyState
                        icon={<IconCategory size={32} stroke={1.4} />}
                        title="No categories yet"
                        description="Create your first category to start adding products."
                    />
                ) : (
                    <Table.ScrollContainer minWidth={640}>
                        <Table verticalSpacing="sm" highlightOnHover>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>Name</Table.Th>
                                    <Table.Th>Parent</Table.Th>
                                    <Table.Th>Products</Table.Th>
                                    <Table.Th>Status</Table.Th>
                                    <Table.Th w={100} />
                                </Table.Tr>
                            </Table.Thead>

                            <Table.Tbody>
                                {rows.map((category) => (
                                    <Table.Tr key={category.id}>
                                        <Table.Td>
                                            <Text size="sm" fw={500}>
                                                {category.name}
                                            </Text>
                                            <Text size="xs" c="dimmed">
                                                /{category.slug}
                                            </Text>
                                        </Table.Td>
                                        <Table.Td>{category.parent_name ?? "-"}</Table.Td>
                                        <Table.Td>{category.product_count}</Table.Td>
                                        <Table.Td>
                                            <Badge
                                                variant="light"
                                                color={category.is_active ? "green" : "gray"}
                                            >
                                                {category.is_active ? "Active" : "Hidden"}
                                            </Badge>
                                        </Table.Td>
                                        <Table.Td>
                                            <Group gap={4} justify="flex-end" wrap="nowrap">
                                                <ActionIcon
                                                    variant="subtle"
                                                    color="gray"
                                                    aria-label={`Edit ${category.name}`}
                                                    onClick={() => openEdit(category)}
                                                >
                                                    <IconPencil size={16} />
                                                </ActionIcon>
                                                <ActionIcon
                                                    variant="subtle"
                                                    color="red"
                                                    aria-label={`Delete ${category.name}`}
                                                    onClick={() => setDeleting(category)}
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
                )}
            </Paper>

            <Modal
                opened={formOpen}
                onClose={() => setFormOpen(false)}
                title={editing ? "Edit category" : "New category"}
                centered
            >
                {formOpen && (
                    <CategoryForm
                        key={editing?.id ?? "new"}
                        categories={rows}
                        editing={editing}
                        onClose={() => setFormOpen(false)}
                    />
                )}
            </Modal>

            <ConfirmModal
                opened={deleting !== null}
                title="Delete category"
                message={`Delete "${deleting?.name}"? This cannot be undone.`}
                loading={removeMutation.isPending}
                onCancel={() => setDeleting(null)}
                onConfirm={() => deleting && removeMutation.mutate(deleting.id)}
            />
        </>
    );
}

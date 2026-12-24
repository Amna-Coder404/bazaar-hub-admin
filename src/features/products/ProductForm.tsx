import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
    ActionIcon,
    Alert,
    Badge,
    Box,
    Button,
    Checkbox,
    Divider,
    FileButton,
    Grid,
    Group,
    Loader,
    NumberInput,
    Select,
    SimpleGrid,
    Stack,
    Switch,
    Text,
    TextInput,
    Textarea,
} from "@mantine/core";
import { IconPlus, IconStar, IconTrash, IconUpload } from "@tabler/icons-react";

import { useApi } from "../../hooks/useApi";
import { useUpload } from "../../hooks/useUpload";
import { notifySuccess } from "../../hooks/useNotify";
import { errorMessage } from "../../services/api";
import { PRODUCT_STATUS_OPTIONS } from "../../utils/constants";
import type { Category } from "../categories/category.types";
import { createProduct, updateProduct } from "./productService";
import type { ProductDetail, ProductInput, ProductStatus } from "./product.types";

interface VariantRow {
    key: string;
    id?: string;
    sku: string;
    size: string;
    color: string;
    price_override: number | string;
    stock_quantity: number | string;
    is_active: boolean;
}

interface ImageRow {
    key: string;
    id?: string;
    image_url: string;
    alt_text: string;
}

interface ProductFormProps {
    initial: ProductDetail | null;
    categories: Category[];
    onClose: () => void;
}

const newKey = () => crypto.randomUUID();

const emptyVariant = (): VariantRow => ({
    key: newKey(),
    sku: "",
    size: "",
    color: "",
    price_override: "",
    stock_quantity: 0,
    is_active: true,
});

const MAX_IMAGES = 20;

function isValidUrl(value: string) {
    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch {
        return false;
    }
}

export default function ProductForm({ initial, categories, onClose }: ProductFormProps) {
    const api = useApi();
    const upload = useUpload();
    const queryClient = useQueryClient();

    const [name, setName] = useState(initial?.name ?? "");
    const [categoryId, setCategoryId] = useState<string | null>(initial?.category_id ?? null);
    const [description, setDescription] = useState(initial?.description ?? "");
    const [price, setPrice] = useState<number | string>(
        initial ? Number(initial.price) : ""
    );
    const [comparePrice, setComparePrice] = useState<number | string>(
        initial?.compare_at_price ? Number(initial.compare_at_price) : ""
    );
    const [status, setStatus] = useState<ProductStatus>(initial?.status ?? "draft");
    const [featured, setFeatured] = useState(initial?.is_featured ?? false);

    const [images, setImages] = useState<ImageRow[]>(
        (initial?.images ?? []).map((image) => ({
            key: newKey(),
            id: image.id,
            image_url: image.image_url,
            alt_text: image.alt_text ?? "",
        }))
    );
    const [uploading, setUploading] = useState(0);
    const [urlInput, setUrlInput] = useState("");

    const [variants, setVariants] = useState<VariantRow[]>(
        initial && initial.variants.length > 0
            ? initial.variants.map((variant) => ({
                  key: newKey(),
                  id: variant.id,
                  sku: variant.sku,
                  size: variant.size ?? "",
                  color: variant.color ?? "",
                  price_override:
                      variant.price_override === null ? "" : Number(variant.price_override),
                  stock_quantity: variant.stock_quantity,
                  is_active: variant.is_active,
              }))
            : [emptyVariant()]
    );

    const [error, setError] = useState("");

    const categoryOptions = useMemo(
        () =>
            categories
                .filter((category) => category.is_active || category.id === initial?.category_id)
                .map((category) => ({
                    value: category.id,
                    label: category.parent_name
                        ? `${category.parent_name} / ${category.name}`
                        : category.name,
                })),
        [categories, initial?.category_id]
    );

    const mutation = useMutation({
        mutationFn: (input: ProductInput) =>
            initial ? updateProduct(api, initial.id, input) : createProduct(api, input),
        onSuccess: () => {
            notifySuccess(initial ? "Product updated." : "Product created.");
            queryClient.invalidateQueries({ queryKey: ["products"] });
            queryClient.invalidateQueries({ queryKey: ["product"] });
            queryClient.invalidateQueries({ queryKey: ["inventory"] });
            queryClient.invalidateQueries({ queryKey: ["categories"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            onClose();
        },
        onError: (err) => setError(errorMessage(err)),
    });

    function updateVariant(key: string, patch: Partial<VariantRow>) {
        setVariants((rows) => rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
    }

    async function handleFiles(files: File[]) {
        setError("");

        for (const file of files) {
            if (images.length + uploading >= MAX_IMAGES) {
                setError(`A product can have at most ${MAX_IMAGES} images.`);
                break;
            }

            setUploading((count) => count + 1);

            try {
                const url = await upload(file);

                setImages((rows) => [...rows, { key: newKey(), image_url: url, alt_text: "" }]);
            } catch (err) {
                setError(errorMessage(err, "Upload failed."));
            } finally {
                setUploading((count) => count - 1);
            }
        }
    }

    function addImageUrl() {
        const url = urlInput.trim();

        if (!url) return;

        if (!isValidUrl(url)) {
            setError("Enter a full image address starting with http:// or https://");
            return;
        }

        if (images.length >= MAX_IMAGES) {
            setError(`A product can have at most ${MAX_IMAGES} images.`);
            return;
        }

        setError("");
        setImages((rows) => [...rows, { key: newKey(), image_url: url, alt_text: "" }]);
        setUrlInput("");
    }

    function makeMain(key: string) {
        setImages((rows) => {
            const chosen = rows.find((row) => row.key === key);

            return chosen ? [chosen, ...rows.filter((row) => row.key !== key)] : rows;
        });
    }

    function submit() {
        setError("");

        if (uploading > 0) return setError("Please wait for the images to finish uploading.");
        if (!name.trim()) return setError("Product name is required.");
        if (!categoryId) return setError("Please choose a category.");

        const priceNumber = Number(price);

        if (price === "" || !Number.isFinite(priceNumber) || priceNumber < 0) {
            return setError("Enter a valid price.");
        }

        const compareNumber = comparePrice === "" ? null : Number(comparePrice);

        if (compareNumber !== null && !(compareNumber > priceNumber)) {
            return setError("Compare-at price must be higher than the price.");
        }

        const cleanImages = images.filter((image) => image.image_url.trim());

        for (const image of cleanImages) {
            if (!isValidUrl(image.image_url.trim())) {
                return setError(`"${image.image_url}" is not a valid image URL.`);
            }
        }

        const cleanVariants = variants.filter(
            (variant) => variant.sku.trim() || variant.size.trim() || variant.color.trim()
        );

        const seen = new Set<string>();

        for (const variant of cleanVariants) {
            const sku = variant.sku.trim().toUpperCase();

            if (!sku) return setError("Every variant needs a SKU.");
            if (seen.has(sku)) return setError(`SKU "${sku}" is used more than once.`);
            seen.add(sku);

            const stock = Number(variant.stock_quantity);

            if (variant.stock_quantity === "" || !Number.isInteger(stock) || stock < 0) {
                return setError(`Enter a valid stock quantity for ${sku}.`);
            }

            if (variant.price_override !== "" && Number(variant.price_override) < 0) {
                return setError(`Price override for ${sku} cannot be negative.`);
            }
        }

        if (status === "active" && cleanVariants.length === 0) {
            return setError("Add at least one variant (SKU and stock) before making a product active.");
        }

        mutation.mutate({
            name: name.trim(),
            category_id: categoryId,
            description: description.trim() || null,
            price: priceNumber,
            compare_at_price: compareNumber,
            status,
            is_featured: featured,
            images: cleanImages.map((image, index) => ({
                id: image.id,
                image_url: image.image_url.trim(),
                alt_text: image.alt_text.trim() || null,
                sort_order: index,
                is_primary: index === 0,
            })),
            variants: cleanVariants.map((variant) => ({
                id: variant.id,
                sku: variant.sku.trim().toUpperCase(),
                size: variant.size.trim() || null,
                color: variant.color.trim() || null,
                price_override:
                    variant.price_override === "" ? null : Number(variant.price_override),
                stock_quantity: Number(variant.stock_quantity),
                is_active: variant.is_active,
            })),
        });
    }

    return (
        <Stack gap="md">
            {error && (
                <Alert color="red" role="alert">
                    {error}
                </Alert>
            )}

            <TextInput
                label="Product name"
                value={name}
                maxLength={200}
                onChange={(e) => setName(e.currentTarget.value)}
                required
                data-autofocus
            />

            <Grid>
                <Grid.Col span={{ base: 12, sm: 6 }}>
                    <Select
                        label="Category"
                        placeholder="Choose a category"
                        data={categoryOptions}
                        value={categoryId}
                        onChange={setCategoryId}
                        searchable
                        required
                        nothingFoundMessage="No categories - create one first"
                    />
                </Grid.Col>

                <Grid.Col span={{ base: 12, sm: 6 }}>
                    <Select
                        label="Status"
                        data={PRODUCT_STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))}
                        value={status}
                        allowDeselect={false}
                        onChange={(value) => setStatus((value as ProductStatus) ?? "draft")}
                    />
                </Grid.Col>

                <Grid.Col span={{ base: 12, sm: 6 }}>
                    <NumberInput
                        label="Price (Rs.)"
                        value={price}
                        onChange={setPrice}
                        min={0}
                        decimalScale={2}
                        thousandSeparator=","
                        required
                    />
                </Grid.Col>

                <Grid.Col span={{ base: 12, sm: 6 }}>
                    <NumberInput
                        label="Compare-at price (Rs.)"
                        description="Original price shown as crossed out"
                        value={comparePrice}
                        onChange={setComparePrice}
                        min={0}
                        decimalScale={2}
                        thousandSeparator=","
                    />
                </Grid.Col>
            </Grid>

            <Textarea
                label="Description"
                value={description}
                autosize
                minRows={3}
                maxRows={8}
                onChange={(e) => setDescription(e.currentTarget.value)}
            />

            <Switch
                label="Featured product"
                checked={featured}
                onChange={(e) => setFeatured(e.currentTarget.checked)}
            />

            <Divider label="Images (the first image is the main one)" labelPosition="left" />

            <Stack gap="sm">
                {(images.length > 0 || uploading > 0) && (
                    <SimpleGrid cols={{ base: 3, sm: 4 }} spacing="xs">
                        {images.map((image, index) => (
                            <Box
                                key={image.key}
                                pos="relative"
                                style={{
                                    aspectRatio: "1 / 1",
                                    borderRadius: 8,
                                    overflow: "hidden",
                                    border: "1px solid var(--mantine-color-gray-3)",
                                }}
                            >
                                <img
                                    src={image.image_url}
                                    alt={image.alt_text || `Product image ${index + 1}`}
                                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                                />

                                {index === 0 && (
                                    <Badge pos="absolute" top={4} left={4} size="xs" color="dark">
                                        Main
                                    </Badge>
                                )}

                                <Group gap={4} pos="absolute" top={4} right={4} wrap="nowrap">
                                    {index !== 0 && (
                                        <ActionIcon
                                            size="sm"
                                            variant="white"
                                            aria-label="Make main image"
                                            onClick={() => makeMain(image.key)}
                                        >
                                            <IconStar size={14} />
                                        </ActionIcon>
                                    )}
                                    <ActionIcon
                                        size="sm"
                                        variant="white"
                                        color="red"
                                        aria-label="Remove image"
                                        onClick={() =>
                                            setImages((rows) => rows.filter((row) => row.key !== image.key))
                                        }
                                    >
                                        <IconTrash size={14} />
                                    </ActionIcon>
                                </Group>
                            </Box>
                        ))}

                        {Array.from({ length: uploading }).map((_, index) => (
                            <Box
                                key={`uploading-${index}`}
                                style={{
                                    aspectRatio: "1 / 1",
                                    borderRadius: 8,
                                    display: "grid",
                                    placeItems: "center",
                                    border: "1px dashed var(--mantine-color-gray-4)",
                                }}
                            >
                                <Loader size="sm" color="dark" />
                            </Box>
                        ))}
                    </SimpleGrid>
                )}

                <Group gap="xs" align="flex-end">
                    <FileButton
                        onChange={handleFiles}
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        multiple
                    >
                        {(props) => (
                            <Button
                                {...props}
                                variant="light"
                                color="dark"
                                leftSection={<IconUpload size={16} />}
                            >
                                Upload from device
                            </Button>
                        )}
                    </FileButton>

                    <Text size="xs" c="dimmed">
                        JPG, PNG, WebP or GIF. You can pick several at once.
                    </Text>
                </Group>

                <Group gap="xs" wrap="nowrap" align="flex-end">
                    <TextInput
                        style={{ flex: 1 }}
                        size="xs"
                        placeholder="Or paste an image address: https://..."
                        aria-label="Image URL"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.currentTarget.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.preventDefault();
                                addImageUrl();
                            }
                        }}
                    />
                    <Button size="xs" variant="default" onClick={addImageUrl}>
                        Add URL
                    </Button>
                </Group>
            </Stack>

            <Divider label="Variants (size, colour and stock)" labelPosition="left" />

            <Stack gap="sm">
                {variants.map((variant, index) => (
                    <Stack
                        key={variant.key}
                        gap="xs"
                        p="sm"
                        style={{ border: "1px solid var(--mantine-color-gray-3)", borderRadius: 8 }}
                    >
                        <Group justify="space-between">
                            <Text size="sm" fw={600}>
                                Variant {index + 1}
                            </Text>
                            <ActionIcon
                                variant="subtle"
                                color="red"
                                aria-label={`Remove variant ${index + 1}`}
                                onClick={() =>
                                    setVariants((rows) =>
                                        rows.length === 1 ? [emptyVariant()] : rows.filter((row) => row.key !== variant.key)
                                    )
                                }
                            >
                                <IconTrash size={16} />
                            </ActionIcon>
                        </Group>

                        <Grid gap="xs">
                            <Grid.Col span={{ base: 12, sm: 4 }}>
                                <TextInput
                                    label="SKU"
                                    value={variant.sku}
                                    maxLength={100}
                                    onChange={(e) => updateVariant(variant.key, { sku: e.currentTarget.value })}
                                />
                            </Grid.Col>
                            <Grid.Col span={{ base: 6, sm: 4 }}>
                                <TextInput
                                    label="Size"
                                    value={variant.size}
                                    maxLength={50}
                                    onChange={(e) => updateVariant(variant.key, { size: e.currentTarget.value })}
                                />
                            </Grid.Col>
                            <Grid.Col span={{ base: 6, sm: 4 }}>
                                <TextInput
                                    label="Colour"
                                    value={variant.color}
                                    maxLength={80}
                                    onChange={(e) => updateVariant(variant.key, { color: e.currentTarget.value })}
                                />
                            </Grid.Col>
                            <Grid.Col span={{ base: 6, sm: 4 }}>
                                <NumberInput
                                    label="Stock"
                                    value={variant.stock_quantity}
                                    min={0}
                                    allowDecimal={false}
                                    allowNegative={false}
                                    onChange={(value) => updateVariant(variant.key, { stock_quantity: value })}
                                />
                            </Grid.Col>
                            <Grid.Col span={{ base: 6, sm: 4 }}>
                                <NumberInput
                                    label="Price override"
                                    placeholder="Same as product"
                                    value={variant.price_override}
                                    min={0}
                                    decimalScale={2}
                                    onChange={(value) => updateVariant(variant.key, { price_override: value })}
                                />
                            </Grid.Col>
                            <Grid.Col span={{ base: 12, sm: 4 }}>
                                <Checkbox
                                    mt={{ base: 0, sm: 30 }}
                                    label="Active"
                                    checked={variant.is_active}
                                    onChange={(e) => updateVariant(variant.key, { is_active: e.currentTarget.checked })}
                                />
                            </Grid.Col>
                        </Grid>
                    </Stack>
                ))}

                <Button
                    variant="light"
                    color="dark"
                    size="xs"
                    leftSection={<IconPlus size={14} />}
                    onClick={() => setVariants((rows) => [...rows, emptyVariant()])}
                    style={{ alignSelf: "flex-start" }}
                >
                    Add variant
                </Button>
            </Stack>

            <Group justify="flex-end" mt="md">
                <Button variant="default" onClick={onClose} disabled={mutation.isPending}>
                    Cancel
                </Button>
                <Button color="dark" onClick={submit} loading={mutation.isPending} disabled={uploading > 0}>
                    {initial ? "Save changes" : "Create product"}
                </Button>
            </Group>
        </Stack>
    );
}

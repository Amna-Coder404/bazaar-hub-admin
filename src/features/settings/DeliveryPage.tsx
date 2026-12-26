import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, NumberInput, Paper, Stack, Text } from "@mantine/core";

import PageHeader from "../../components/common/PageHeader";
import Loading from "../../components/common/Loading";
import { useApi } from "../../hooks/useApi";
import { notifyError, notifySuccess } from "../../hooks/useNotify";
import { errorMessage } from "../../services/api";
import type { ApiItem, Money } from "../../types";
import { formatMoney } from "../../utils/format";

interface Delivery {
    delivery_fee: Money;
    free_delivery_over: Money;
}

function DeliveryForm({ initial }: { initial: Delivery }) {
    const api = useApi();
    const queryClient = useQueryClient();
    const [fee, setFee] = useState<string | number>(Number(initial.delivery_fee));
    const [freeOver, setFreeOver] = useState<string | number>(Number(initial.free_delivery_over));

    const save = useMutation({
        mutationFn: () =>
            api<ApiItem<Delivery>>("/admin/settings/delivery", {
                method: "PUT",
                body: { delivery_fee: Number(fee), free_delivery_over: Number(freeOver) },
            }),
        onSuccess: () => {
            notifySuccess("Delivery settings saved.");
            queryClient.invalidateQueries({ queryKey: ["delivery"] });
        },
        onError: (error) => notifyError(errorMessage(error)),
    });

    return (
        <Paper withBorder radius="md" p="lg" maw={440}>
            <Stack>
                <NumberInput label="Delivery fee (Rs.)" min={0} value={fee} onChange={setFee} />
                <NumberInput
                    label="Free delivery on orders of (Rs.) or more"
                    description="Enter 0 to always charge the fee."
                    min={0}
                    value={freeOver}
                    onChange={setFreeOver}
                />
                <Text size="sm" c="dimmed">
                    {Number(freeOver) > 0
                        ? `Orders under ${formatMoney(freeOver)} pay ${formatMoney(fee)}. Others are free.`
                        : `Every order pays ${formatMoney(fee)}.`}
                </Text>
                <Button
                    color="dark"
                    loading={save.isPending}
                    disabled={fee === "" || freeOver === ""}
                    onClick={() => save.mutate()}
                >
                    Save
                </Button>
            </Stack>
        </Paper>
    );
}

export default function DeliveryPage() {
    const api = useApi();
    const delivery = useQuery({
        queryKey: ["delivery"],
        queryFn: async () => (await api<ApiItem<Delivery>>("/admin/settings/delivery")).data,
    });

    return (
        <>
            <PageHeader title="Delivery" description="Set the delivery fee for the customer app." />
            {delivery.isLoading ? (
                <Loading fullPage={false} message="Loading..." />
            ) : delivery.data ? (
                <DeliveryForm initial={delivery.data} />
            ) : (
                <Alert color="red">{errorMessage(delivery.error)}</Alert>
            )}
        </>
    );
}

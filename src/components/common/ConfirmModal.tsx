import { Button, Group, Modal, Text } from "@mantine/core";

interface ConfirmModalProps {
    opened: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    loading?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

export default function ConfirmModal({
    opened,
    title,
    message,
    confirmLabel = "Delete",
    loading = false,
    onConfirm,
    onCancel,
}: ConfirmModalProps) {
    return (
        <Modal opened={opened} onClose={onCancel} title={title} centered size="sm">
            <Text size="sm">{message}</Text>

            <Group justify="flex-end" mt="lg">
                <Button variant="default" onClick={onCancel} disabled={loading}>
                    Cancel
                </Button>
                <Button color="red" onClick={onConfirm} loading={loading}>
                    {confirmLabel}
                </Button>
            </Group>
        </Modal>
    );
}

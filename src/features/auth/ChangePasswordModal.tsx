import { useState, type FormEvent } from "react";
import { useUser } from "@clerk/react";
import { Alert, Button, Group, Modal, PasswordInput, Stack } from "@mantine/core";

import { changeAdminPassword } from "../../services/authService";
import { notifySuccess } from "../../hooks/useNotify";

interface ChangePasswordModalProps {
    open: boolean;
    onClose: () => void;
}

function clerkErrorMessage(error: unknown) {
    if (
        error &&
        typeof error === "object" &&
        "errors" in error &&
        Array.isArray(error.errors) &&
        error.errors[0]?.longMessage
    ) {
        return String(error.errors[0].longMessage);
    }

    return error instanceof Error ? error.message : "Unable to update password.";
}

export default function ChangePasswordModal({
    open,
    onClose,
}: ChangePasswordModalProps) {
    const { user } = useUser();

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    function resetForm() {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setError("");
    }

    function handleClose() {
        if (loading) return;
        resetForm();
        onClose();
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");

        if (!user) {
            setError("Your session has expired. Please sign in again.");
            return;
        }

        if (!currentPassword || !newPassword || !confirmPassword) {
            setError("Please complete all fields.");
            return;
        }

        if (newPassword.length < 8) {
            setError("New password must contain at least 8 characters.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("New passwords do not match.");
            return;
        }

        if (currentPassword === newPassword) {
            setError("Your new password must be different.");
            return;
        }

        try {
            setLoading(true);

            await changeAdminPassword(user, currentPassword, newPassword);

            notifySuccess("Password changed successfully.");
            resetForm();
            onClose();
        } catch (err) {
            setError(clerkErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }

    return (
        <Modal
            opened={open}
            onClose={handleClose}
            title="Change password"
            centered
            closeOnClickOutside={!loading}
        >
            <form onSubmit={handleSubmit}>
                <Stack>
                    {error && (
                        <Alert color="red" role="alert">
                            {error}
                        </Alert>
                    )}

                    <PasswordInput
                        label="Current password"
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.currentTarget.value)}
                        required
                    />

                    <PasswordInput
                        label="New password"
                        description="At least 8 characters"
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.currentTarget.value)}
                        required
                    />

                    <PasswordInput
                        label="Confirm new password"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.currentTarget.value)}
                        required
                    />

                    <Group justify="flex-end" mt="sm">
                        <Button variant="default" onClick={handleClose} disabled={loading}>
                            Cancel
                        </Button>
                        <Button type="submit" color="dark" loading={loading}>
                            Update password
                        </Button>
                    </Group>
                </Stack>
            </form>
        </Modal>
    );
}

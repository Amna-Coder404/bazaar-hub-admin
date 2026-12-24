import { Button, Center, Paper, Stack, Text, Title } from "@mantine/core";
import { useClerk } from "@clerk/react";

interface AccessDeniedProps {
    title?: string;
    message?: string;
    onRetry?: () => void;
}

export default function AccessDenied({
    title = "Access denied",
    message = "Your account does not have administrator permissions for Bazaar Hub.",
    onRetry,
}: AccessDeniedProps) {
    const { signOut } = useClerk();

    return (
        <Center mih="100vh" p="md">
            <Paper withBorder p="xl" radius="lg" maw={420} w="100%">
                <Stack align="center">
                    <Title order={2}>{title}</Title>

                    <Text c="dimmed" ta="center">
                        {message}
                    </Text>

                    {onRetry && (
                        <Button fullWidth variant="default" onClick={onRetry}>
                            Try again
                        </Button>
                    )}

                    <Button
                        color="dark"
                        fullWidth
                        onClick={() => signOut({ redirectUrl: "/login" })}
                    >
                        Sign out
                    </Button>
                </Stack>
            </Paper>
        </Center>
    );
}

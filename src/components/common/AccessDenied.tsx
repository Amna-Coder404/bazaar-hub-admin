
import { Button, Center, Paper, Stack, Text, Title } from "@mantine/core";
import { useClerk } from "@clerk/react";

export default function AccessDenied() {
    const { signOut } = useClerk();

    return (
        <Center mih="100vh" p="md">
            <Paper withBorder p="xl" radius="lg" maw={420} w="100%">
                <Stack align="center">
                    <Title order={2}>Access denied</Title>

                    <Text c="dimmed" ta="center">
                        Your account does not have administrator
                        permissions for Bazaar Hub.
                    </Text>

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

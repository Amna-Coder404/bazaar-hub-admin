
import { useClerk, useUser } from "@clerk/react";
import {
    AppShell,
    Avatar,
    Button,
    Group,
    Stack,
    Text,
    Title,
} from "@mantine/core";

export default function DashboardPage() {
    const { user } = useUser();
    const { signOut } = useClerk();

    return (
        <AppShell padding="lg">
            <AppShell.Header p="md">
                <Group justify="space-between" h="100%" px="md">
                    <Title order={3}>Bazaar Hub</Title>

                    <Group>
                        <Avatar src={user?.imageUrl} radius="xl">
                            {user?.firstName?.charAt(0)}
                        </Avatar>

                        <Text size="sm">
                            {user?.fullName || user?.primaryEmailAddress?.emailAddress}
                        </Text>

                        <Button
                            variant="light"
                            color="red"
                            onClick={() => signOut({ redirectUrl: "/login" })}
                        >
                            Sign out
                        </Button>
                    </Group>
                </Group>
            </AppShell.Header>

            <AppShell.Main>
                <Stack gap="xs">
                    <Title order={2}>Dashboard</Title>

                    <Text c="dimmed">
                        Welcome to Bazaar Hub administration.
                    </Text>

                    <Text size="sm">
                        Your administrator access has been verified.
                    </Text>
                </Stack>
            </AppShell.Main>
        </AppShell>
    );
}

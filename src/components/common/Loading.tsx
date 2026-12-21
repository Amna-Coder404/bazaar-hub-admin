
import { Center, Loader, Stack, Text } from "@mantine/core";

interface LoadingProps {
    message?: string;
}

export default function Loading({
    message = "Please wait...",
}: LoadingProps) {
    return (
        <Center mih="100vh">
            <Stack align="center" gap="sm">
                <Loader size="md" />
                <Text size="sm" c="dimmed">
                    {message}
                </Text>
            </Stack>
        </Center>
    );
}

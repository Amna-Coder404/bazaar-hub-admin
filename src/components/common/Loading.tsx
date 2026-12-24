import { Center, Loader, Stack, Text } from "@mantine/core";

interface LoadingProps {
    message?: string;
    fullPage?: boolean;
}

export default function Loading({
    message = "Please wait...",
    fullPage = true,
}: LoadingProps) {
    return (
        <Center mih={fullPage ? "100vh" : 220}>
            <Stack align="center" gap="sm">
                <Loader size="md" color="dark" />
                <Text size="sm" c="dimmed">
                    {message}
                </Text>
            </Stack>
        </Center>
    );
}

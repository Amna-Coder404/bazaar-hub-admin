import {
    Avatar,
    Burger,
    Group,
    Menu,
    Text,
    Title,
    UnstyledButton,
} from "@mantine/core";
import { useClerk, useUser } from "@clerk/react";
import { IconKey, IconLogout } from "@tabler/icons-react";

interface HeaderProps {
    navOpened: boolean;
    onToggleNav: () => void;
    onChangePassword: () => void;
}

export default function Header({
    navOpened,
    onToggleNav,
    onChangePassword,
}: HeaderProps) {
    const { user } = useUser();
    const { signOut } = useClerk();

    const name =
        user?.fullName ||
        user?.primaryEmailAddress?.emailAddress ||
        "Administrator";

    return (
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap">
                <Burger
                    opened={navOpened}
                    onClick={onToggleNav}
                    hiddenFrom="sm"
                    size="sm"
                    aria-label="Toggle navigation"
                />
                <Title order={3}>Bazaar Hub</Title>
                <Text size="xs" c="dimmed" visibleFrom="xs">
                    Admin
                </Text>
            </Group>

            <Menu position="bottom-end" width={220}>
                <Menu.Target>
                    <UnstyledButton aria-label="Account menu">
                        <Group gap="xs" wrap="nowrap">
                            <Avatar src={user?.imageUrl} radius="xl" size="sm">
                                {name.charAt(0).toUpperCase()}
                            </Avatar>
                            <Text size="sm" fw={500} visibleFrom="sm" maw={180} truncate>
                                {name}
                            </Text>
                        </Group>
                    </UnstyledButton>
                </Menu.Target>

                <Menu.Dropdown>
                    <Menu.Item
                        leftSection={<IconKey size={16} />}
                        onClick={onChangePassword}
                    >
                        Change password
                    </Menu.Item>

                    <Menu.Item
                        color="red"
                        leftSection={<IconLogout size={16} />}
                        onClick={() => signOut({ redirectUrl: "/login" })}
                    >
                        Sign out
                    </Menu.Item>
                </Menu.Dropdown>
            </Menu>
        </Group>
    );
}

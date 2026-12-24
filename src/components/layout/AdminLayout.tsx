import { AppShell } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { Outlet } from "react-router-dom";

import Header from "./Header";
import Sidebar from "./Sidebar";
import ChangePasswordModal from "../../features/auth/ChangePasswordModal";

export default function AdminLayout() {
    const [navOpened, { toggle: toggleNav, close: closeNav }] =
        useDisclosure(false);
    const [passwordOpened, { open: openPassword, close: closePassword }] =
        useDisclosure(false);

    return (
        <>
            <AppShell
                header={{ height: 60 }}
                navbar={{
                    width: 240,
                    breakpoint: "sm",
                    collapsed: { mobile: !navOpened },
                }}
                padding="lg"
            >
                <AppShell.Header>
                    <Header
                        navOpened={navOpened}
                        onToggleNav={toggleNav}
                        onChangePassword={openPassword}
                    />
                </AppShell.Header>

                <AppShell.Navbar p="md">
                    <Sidebar onNavigate={closeNav} />
                </AppShell.Navbar>

                <AppShell.Main>
                    <Outlet />
                </AppShell.Main>
            </AppShell>

            <ChangePasswordModal open={passwordOpened} onClose={closePassword} />
        </>
    );
}

import { NavLink as MantineNavLink, ScrollArea, Stack } from "@mantine/core";
import {
    IconBox,
    IconCategory,
    IconLayoutDashboard,
    IconShoppingCart,
    IconStack2,
    IconTruckDelivery,
    IconUsers,
} from "@tabler/icons-react";
import { Link, useLocation } from "react-router-dom";

const links = [
    { label: "Dashboard", to: "/", icon: IconLayoutDashboard },
    { label: "Orders", to: "/orders", icon: IconShoppingCart },
    { label: "Products", to: "/products", icon: IconBox },
    { label: "Categories", to: "/categories", icon: IconCategory },
    { label: "Inventory", to: "/inventory", icon: IconStack2 },
    { label: "Customers", to: "/customers", icon: IconUsers },
    { label: "Delivery", to: "/delivery", icon: IconTruckDelivery },
];

interface SidebarProps {
    onNavigate?: () => void;
}

export default function Sidebar({ onNavigate }: SidebarProps) {
    const { pathname } = useLocation();

    return (
        <ScrollArea>
            <Stack gap={4}>
                {links.map(({ label, to, icon: Icon }) => {
                    const active =
                        to === "/" ? pathname === "/" : pathname.startsWith(to);

                    return (
                        <MantineNavLink
                            key={to}
                            component={Link}
                            to={to}
                            label={label}
                            active={active}
                            color="dark"
                            variant="filled"
                            leftSection={<Icon size={18} stroke={1.7} />}
                            onClick={onNavigate}
                            style={{ borderRadius: 8 }}
                        />
                    );
                })}
            </Stack>
        </ScrollArea>
    );
}

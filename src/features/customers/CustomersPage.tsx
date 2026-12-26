import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Alert, Paper, Table, Text, TextInput } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { IconSearch, IconUsersGroup } from "@tabler/icons-react";

import PageHeader from "../../components/common/PageHeader";
import EmptyState from "../../components/common/EmptyState";
import ListFooter from "../../components/common/ListFooter";
import Loading from "../../components/common/Loading";
import { useApi } from "../../hooks/useApi";
import { errorMessage } from "../../services/api";
import { PAGE_SIZE } from "../../utils/constants";
import { formatMoney, formatShortDate } from "../../utils/format";
import { listCustomers } from "./customerService";

export default function CustomersPage() {
    const api = useApi();

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [debouncedSearch] = useDebouncedValue(search, 350);

    const customers = useQuery({
        queryKey: ["customers", { page, debouncedSearch }],
        queryFn: () =>
            listCustomers(api, {
                page,
                limit: PAGE_SIZE,
                search: debouncedSearch.trim(),
            }),
        placeholderData: keepPreviousData,
    });

    return (
        <>
            <PageHeader title="Customers" description="People who have registered in your store." />

            <TextInput
                placeholder="Search by name, email or phone"
                leftSection={<IconSearch size={16} />}
                value={search}
                maw={360}
                mb="md"
                onChange={(e) => {
                    setSearch(e.currentTarget.value);
                    setPage(1);
                }}
            />

            {customers.isError && (
                <Alert color="red" mb="md" title="Unable to load customers">
                    {errorMessage(customers.error)}
                </Alert>
            )}

            <Paper withBorder radius="md" p="md">
                {customers.isLoading ? (
                    <Loading fullPage={false} message="Loading customers..." />
                ) : customers.data && customers.data.data.length > 0 ? (
                    <>
                        <Table.ScrollContainer minWidth={900}>
                            <Table verticalSpacing="sm" highlightOnHover>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>Customer</Table.Th>
                                        <Table.Th>Phone</Table.Th>
                                        <Table.Th>Address</Table.Th>
                                        <Table.Th>Orders</Table.Th>
                                        <Table.Th>Total spent</Table.Th>
                                        <Table.Th>Last order</Table.Th>
                                        <Table.Th>Joined</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>

                                <Table.Tbody>
                                    {customers.data.data.map((customer) => (
                                        <Table.Tr key={customer.id}>
                                            <Table.Td>
                                                <Text size="sm" fw={500}>
                                                    {customer.full_name || "-"}
                                                </Text>
                                                <Text size="xs" c="dimmed">
                                                    {customer.email}
                                                </Text>
                                            </Table.Td>
                                            <Table.Td>{customer.phone || "-"}</Table.Td>
                                            <Table.Td maw={260}>
                                                <Text size="sm">{customer.address || "-"}</Text>
                                                <Text size="xs" c="dimmed">
                                                    {customer.city}
                                                </Text>
                                            </Table.Td>
                                            <Table.Td>{customer.order_count}</Table.Td>
                                            <Table.Td>{formatMoney(customer.total_spent)}</Table.Td>
                                            <Table.Td>{formatShortDate(customer.last_order_at)}</Table.Td>
                                            <Table.Td>{formatShortDate(customer.created_at)}</Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </Table.ScrollContainer>

                        <ListFooter pagination={customers.data.pagination} onPageChange={setPage} />
                    </>
                ) : (
                    <EmptyState
                        icon={<IconUsersGroup size={32} stroke={1.4} />}
                        title="No customers found"
                        description="Customers appear here after they create an account in your store."
                    />
                )}
            </Paper>
        </>
    );
}

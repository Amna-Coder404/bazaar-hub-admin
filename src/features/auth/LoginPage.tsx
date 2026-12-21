
import { useState, type FormEvent } from "react";
import { useSignIn, useAuth } from "@clerk/react";
import { Navigate, useNavigate } from "react-router-dom";

import {
    Center,
    Container,
    Paper,
    Stack,
    Text,
    Title,
    TextInput,
    PasswordInput,
    Select,
    Button,
    Alert,
} from "@mantine/core";

export default function LoginPage() {
    const { isLoaded, isSignedIn } = useAuth();

    const { signIn, errors, fetchStatus } = useSignIn();

    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState<string | null>("admin");

    const [error, setError] = useState("");

    const loading = fetchStatus === "fetching";

    if (!isLoaded) {
        return <Center mih="100vh">Loading...</Center>;
    }

    if (isSignedIn) {
        return <Navigate to="/" replace />;
    }

    const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!email.trim() || !password || !role) {
            setError("Please fill in all fields.");
            return;
        }

        try {
            setError("");

            // 1. Authenticate with Clerk
            const { error: signInError } = await signIn.password({
                emailAddress: email.trim(),
                password,
            });

            if (signInError) {
                setError(signInError.message || "Invalid credentials.");
                return;
            }

            // 2. Check authentication status
            if (signIn.status === "complete") {

                // 3. Activate the authenticated session
                await signIn.finalize({
                    navigate: ({ session, decorateUrl }) => {
                        if (session?.currentTask) {
                            console.log("Session task:", session.currentTask);
                            return;
                        }

                        const url = decorateUrl("/");

                        if (url.startsWith("http")) {
                            window.location.href = url;
                        } else {
                            navigate(url, { replace: true });
                        }
                    },
                });

            } else if (signIn.status === "needs_second_factor") {
                setError("Additional verification is required.");

            } else if (signIn.status === "needs_client_trust") {
                setError("Email verification is required. Please complete device verification.");

            } else {
                setError("Authentication could not be completed.");
            }

        } catch (err) {
            console.error("Login error:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong. Please try again."
            );
        }
    };

    return (
        <Center mih="100vh" bg="#f8f9fa" p="md">
            <Container size={420} w="100%">

                <Stack align="center" mb="xl" gap={5}>
                    <Title order={2} c="dark">
                        Bazaar Hub
                    </Title>

                    <Text c="dimmed" size="sm">
                        Admin Dashboard
                    </Text>
                </Stack>

                <Paper shadow="sm" radius="lg" p="xl" withBorder>

                    <form onSubmit={handleLogin}>
                        <Stack gap="md">

                            <Title order={3}>
                                Welcome Back
                            </Title>

                            <Text size="sm" c="dimmed">
                                Sign in to manage your store.
                            </Text>

                            {error && (
                                <Alert color="red" radius="md">
                                    {error}
                                </Alert>
                            )}

                            {errors.fields.identifier && (
                                <Alert color="red">
                                    {errors.fields.identifier.message}
                                </Alert>
                            )}

                            {errors.fields.password && (
                                <Alert color="red">
                                    {errors.fields.password.message}
                                </Alert>
                            )}

                            <TextInput
                                label="Email Address"
                                placeholder="Enter your email"
                                type="email"
                                autoComplete="username"
                                value={email}
                                onChange={(e) =>
                                    setEmail(e.currentTarget.value)
                                }
                                required
                            />

                            <PasswordInput
                                label="Password"
                                placeholder="Enter your password"
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) =>
                                    setPassword(e.currentTarget.value)
                                }
                                required
                            />

                            <Select
                                label="Role"
                                placeholder="Select your role"
                                data={[
                                    { value: "admin", label: "Admin" },
                                    { value: "customer", label: "Customer" },
                                ]}
                                value={role}
                                onChange={setRole}
                                required
                            />

                            <Button
                                fullWidth
                                mt="sm"
                                type="submit"
                                loading={loading}
                                disabled={loading}
                            >
                                Sign In
                            </Button>

                        </Stack>
                    </form>

                </Paper>

                <Text ta="center" size="xs" c="dimmed" mt="md">
                    Authorized store administrators only.
                </Text>

            </Container>
        </Center>
    );
}

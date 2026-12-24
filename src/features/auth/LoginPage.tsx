import { useState, type FormEvent } from "react";
import { useAuth, useSignIn } from "@clerk/react";
import { Navigate, useNavigate } from "react-router-dom";

import {
    Alert,
    Button,
    Center,
    Container,
    Paper,
    PasswordInput,
    Stack,
    Text,
    TextInput,
    Title,
} from "@mantine/core";

import Loading from "../../components/common/Loading";

type Step = "credentials" | "verify";
type VerifyMethod = "email_code" | "totp" | "phone_code";

const METHOD_TEXT: Record<VerifyMethod, string> = {
    email_code: "Enter the verification code we sent to your email.",
    phone_code: "Enter the verification code we sent to your phone.",
    totp: "Enter the code from your authenticator app.",
};

export default function LoginPage() {
    const { isLoaded, isSignedIn } = useAuth();
    const { signIn, errors, fetchStatus } = useSignIn();
    const navigate = useNavigate();

    const [step, setStep] = useState<Step>("credentials");
    const [method, setMethod] = useState<VerifyMethod>("email_code");

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [code, setCode] = useState("");

    const [error, setError] = useState("");

    const loading = fetchStatus === "fetching";

    if (!isLoaded) {
        return <Loading message="Loading..." />;
    }

    if (isSignedIn) {
        return <Navigate to="/" replace />;
    }

    async function finishSignIn() {
        const { error: finalizeError } = await signIn.finalize({
            navigate: ({ session, decorateUrl }) => {
                if (session?.currentTask) {
                    setError(
                        "Your account needs an additional setup step before you can sign in."
                    );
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

        if (finalizeError) {
            setError(finalizeError.message || "Unable to complete sign in.");
        }
    }

    async function startVerification() {
        const factors = signIn.supportedSecondFactors ?? [];
        const has = (strategy: string) =>
            factors.some((factor) => factor.strategy === strategy);

        if (has("email_code")) {
            const { error: sendError } = await signIn.mfa.sendEmailCode();

            if (sendError) {
                setError(sendError.message || "Unable to send the verification code.");
                return;
            }

            setMethod("email_code");
        } else if (has("phone_code")) {
            const { error: sendError } = await signIn.mfa.sendPhoneCode();

            if (sendError) {
                setError(sendError.message || "Unable to send the verification code.");
                return;
            }

            setMethod("phone_code");
        } else if (has("totp")) {
            setMethod("totp");
        } else {
            setError(
                "This account requires a verification method that is not supported here."
            );
            return;
        }

        setCode("");
        setStep("verify");
    }

    async function handleCredentials(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!email.trim() || !password) {
            setError("Please enter your email and password.");
            return;
        }

        try {
            setError("");

            const { error: signInError } = await signIn.password({
                emailAddress: email.trim(),
                password,
            });

            if (signInError) {
                setError(signInError.message || "Invalid email or password.");
                return;
            }

            if (signIn.status === "complete") {
                await finishSignIn();
            } else if (
                signIn.status === "needs_second_factor" ||
                signIn.status === "needs_client_trust"
            ) {
                await startVerification();
            } else {
                setError("Sign in could not be completed. Please try again.");
            }
        } catch (err) {
            console.error("Login error:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong. Please try again."
            );
        }
    }

    async function handleVerify(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!code.trim()) {
            setError("Please enter the verification code.");
            return;
        }

        try {
            setError("");

            const trimmed = code.trim();

            const result =
                method === "email_code"
                    ? await signIn.mfa.verifyEmailCode({ code: trimmed })
                    : method === "phone_code"
                      ? await signIn.mfa.verifyPhoneCode({ code: trimmed })
                      : await signIn.mfa.verifyTOTP({ code: trimmed });

            if (result.error) {
                setError(result.error.message || "Invalid verification code.");
                return;
            }

            if (signIn.status === "complete") {
                await finishSignIn();
            } else {
                setError("Verification could not be completed. Please try again.");
            }
        } catch (err) {
            console.error("Verification error:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong. Please try again."
            );
        }
    }

    async function backToCredentials() {
        setError("");
        setCode("");
        setStep("credentials");
        await signIn.reset();
    }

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
                    {step === "credentials" ? (
                        <form onSubmit={handleCredentials}>
                            <Stack gap="md">
                                <Title order={3}>Welcome back</Title>

                                <Text size="sm" c="dimmed">
                                    Sign in to manage your store.
                                </Text>

                                {error && (
                                    <Alert color="red" radius="md" role="alert">
                                        {error}
                                    </Alert>
                                )}

                                <TextInput
                                    label="Email address"
                                    placeholder="Enter your email"
                                    type="email"
                                    autoComplete="username"
                                    value={email}
                                    onChange={(e) => setEmail(e.currentTarget.value)}
                                    error={errors.fields.identifier?.message}
                                    required
                                />

                                <PasswordInput
                                    label="Password"
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(e) => setPassword(e.currentTarget.value)}
                                    error={errors.fields.password?.message}
                                    required
                                />

                                <Button
                                    fullWidth
                                    mt="sm"
                                    color="dark"
                                    type="submit"
                                    loading={loading}
                                >
                                    Sign in
                                </Button>
                            </Stack>
                        </form>
                    ) : (
                        <form onSubmit={handleVerify}>
                            <Stack gap="md">
                                <Title order={3}>Verify it&apos;s you</Title>

                                <Text size="sm" c="dimmed">
                                    {METHOD_TEXT[method]}
                                </Text>

                                {error && (
                                    <Alert color="red" radius="md" role="alert">
                                        {error}
                                    </Alert>
                                )}

                                <TextInput
                                    label="Verification code"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    value={code}
                                    onChange={(e) => setCode(e.currentTarget.value)}
                                    required
                                    data-autofocus
                                />

                                <Button
                                    fullWidth
                                    color="dark"
                                    type="submit"
                                    loading={loading}
                                >
                                    Verify and sign in
                                </Button>

                                <Button
                                    fullWidth
                                    variant="subtle"
                                    color="gray"
                                    onClick={backToCredentials}
                                    disabled={loading}
                                >
                                    Back
                                </Button>
                            </Stack>
                        </form>
                    )}
                </Paper>

                <Text ta="center" size="xs" c="dimmed" mt="md">
                    Authorized store administrators only.
                </Text>
            </Container>
        </Center>
    );
}

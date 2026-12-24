import { useAuth } from "@clerk/react";
import { Navigate } from "react-router-dom";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import Loading from "./Loading";
import AccessDenied from "./AccessDenied";
import { ApiError } from "../../services/api";
import { getAdminProfile } from "../../services/authService";
import { useApi } from "../../hooks/useApi";

type Status = "checking" | "allowed" | "signed-out" | "denied" | "error";

interface ProtectedRouteProps {
    children: ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
    const { isLoaded, isSignedIn } = useAuth();
    const api = useApi();

    const [status, setStatus] = useState<Status>("checking");
    const [errorText, setErrorText] = useState("");
    const [attempt, setAttempt] = useState(0);

    const retry = useCallback(() => {
        setStatus("checking");
        setAttempt((value) => value + 1);
    }, []);

    useEffect(() => {
        if (!isLoaded || !isSignedIn) return;

        let cancelled = false;

        async function verifyAdmin() {
            try {
                await getAdminProfile(api);

                if (!cancelled) setStatus("allowed");
            } catch (error) {
                if (cancelled) return;

                if (error instanceof ApiError && error.status === 401) {
                    setStatus("signed-out");
                } else if (error instanceof ApiError && error.status === 403) {
                    setErrorText(error.message);
                    setStatus("denied");
                } else {
                    setErrorText(
                        error instanceof Error
                            ? error.message
                            : "Unable to verify your access."
                    );
                    setStatus("error");
                }
            }
        }

        verifyAdmin();

        return () => {
            cancelled = true;
        };
    }, [isLoaded, isSignedIn, api, attempt]);

    if (!isLoaded || (isSignedIn && status === "checking")) {
        return <Loading message="Verifying administrator access..." />;
    }

    if (!isSignedIn || status === "signed-out") {
        return <Navigate to="/login" replace />;
    }

    if (status === "denied") {
        return <AccessDenied message={errorText || undefined} />;
    }

    if (status === "error") {
        return (
            <AccessDenied
                title="Something went wrong"
                message={errorText}
                onRetry={retry}
            />
        );
    }

    return <>{children}</>;
}

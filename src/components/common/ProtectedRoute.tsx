
import { useAuth } from "@clerk/react";
import { Navigate } from "react-router-dom";
import { useEffect, useState } from "react";

import Loading from "./Loading";
import AccessDenied from "./AccessDenied";
import { getAdminProfile, ApiError } from "../../services/api";

type Status =
    | "checking"
    | "allowed"
    | "signed-out"
    | "denied"
    | "error";

interface ProtectedRouteProps {
    children: React.ReactNode;
}

export default function ProtectedRoute({
    children,
}: ProtectedRouteProps) {
    const { isLoaded, isSignedIn, getToken } = useAuth();

    const [status, setStatus] = useState<Status>("checking");

    useEffect(() => {
        let cancelled = false;

        async function verifyAdmin() {
            if (!isLoaded) return;

            if (!isSignedIn) {
                setStatus("signed-out");
                return;
            }

            setStatus("checking");

            try {
                const token = await getToken();

                if (!token) {
                    setStatus("signed-out");
                    return;
                }

                await getAdminProfile(token);

                if (!cancelled) {
                    setStatus("allowed");
                }
            } catch (error) {
                if (cancelled) return;

                if (error instanceof ApiError && error.status === 401) {
                    setStatus("signed-out");
                } else if (
                    error instanceof ApiError &&
                    error.status === 403
                ) {
                    setStatus("denied");
                } else {
                    setStatus("error");
                }
            }
        }

        verifyAdmin();

        return () => {
            cancelled = true;
        };
    }, [isLoaded, isSignedIn, getToken]);

    if (!isLoaded || status === "checking") {
        return <Loading message="Verifying administrator access..." />;
    }

    if (!isSignedIn || status === "signed-out") {
        return <Navigate to="/login" replace />;
    }

    if (status === "denied") {
        return <AccessDenied />;
    }

    if (status === "error") {
        return (
            <AccessDenied />
        );
    }

    return status === "allowed" ? children : <Loading />;
}

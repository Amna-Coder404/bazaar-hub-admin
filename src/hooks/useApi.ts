import { useMemo } from "react";
import { useAuth } from "@clerk/react";

import { createApi } from "../services/api";

export function useApi() {
    const { getToken } = useAuth();

    return useMemo(() => createApi(() => getToken()), [getToken]);
}

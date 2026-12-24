import { useCallback } from "react";
import { useAuth } from "@clerk/react";

import { uploadImage } from "../services/uploadService";

export function useUpload() {
    const { getToken } = useAuth();

    return useCallback(
        (file: File) => uploadImage(() => getToken(), file),
        [getToken]
    );
}

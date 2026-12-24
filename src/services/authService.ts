import type { useUser } from "@clerk/react";

import type { Api } from "./api";

type ClerkUser = NonNullable<ReturnType<typeof useUser>["user"]>;

export interface AdminProfile {
    id: string;
    clerk_user_id: string;
    full_name: string | null;
    email: string;
    role: "admin" | "customer";
}

export async function getAdminProfile(api: Api) {
    const result = await api<{ success: boolean; data: AdminProfile }>(
        "/auth/me"
    );

    return result.data;
}

export async function changeAdminPassword(
    user: ClerkUser,
    currentPassword: string,
    newPassword: string
) {
    await user.updatePassword({
        currentPassword,
        newPassword,
        signOutOfOtherSessions: true,
    });
}

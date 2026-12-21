
const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!publishableKey) {
    throw new Error("VITE_CLERK_PUBLISHABLE_KEY is missing");
}

export const clerkConfig = {
    publishableKey,
};

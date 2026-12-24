const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!publishableKey) {
    throw new Error(
        "VITE_CLERK_PUBLISHABLE_KEY is missing. Copy .env.example to .env and add your Clerk key."
    );
}

export const clerkConfig = {
    publishableKey,
};

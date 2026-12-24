import React from "react";
import ReactDOM from "react-dom/client";

import { ClerkProvider } from "@clerk/react";
import { MantineProvider } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";
import "./index.css";

import App from "./app/App";
import { clerkConfig } from "./lib/clerk";

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            retry: 1,
            refetchOnWindowFocus: false,
            staleTime: 15_000,
        },
    },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
        <ClerkProvider publishableKey={clerkConfig.publishableKey}>
            <MantineProvider
                theme={{
                    primaryColor: "dark",
                    defaultRadius: "md",
                }}
            >
                <Notifications position="top-right" />
                <QueryClientProvider client={queryClient}>
                    <App />
                </QueryClientProvider>
            </MantineProvider>
        </ClerkProvider>
    </React.StrictMode>
);

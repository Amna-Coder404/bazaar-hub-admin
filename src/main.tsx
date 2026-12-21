
import React from "react";
import ReactDOM from "react-dom/client";

import { ClerkProvider } from "@clerk/react";
import { MantineProvider } from "@mantine/core";

import "@mantine/core/styles.css";
import "./index.css";

import App from "./app/App";

import { clerkConfig } from "./lib/clerk";

ReactDOM.createRoot(
    document.getElementById("root")!
).render(
    <React.StrictMode>
        <ClerkProvider publishableKey={clerkConfig.publishableKey}>
            <MantineProvider>
                <App />
            </MantineProvider>
        </ClerkProvider>
    </React.StrictMode>
);

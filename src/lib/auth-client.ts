import { createAuthClient } from "better-auth/react";

// Runs in the browser and calls /api/auth/* on the same origin, so it needs no URL.
export const authClient = createAuthClient();

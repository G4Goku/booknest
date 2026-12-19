import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/server/auth";

// Better Auth answers every request under /api/auth, such as /api/auth/sign-up/email.
export const { GET, POST } = toNextJsHandler(auth);

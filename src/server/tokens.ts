import "server-only";

import { createHash, randomBytes } from "node:crypto";

/** The form a token is stored and looked up in. The same token always gives the same hash. */
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * A secret for a link. Put `token` in the link and save only `tokenHash`.
 *
 * 32 random bytes are impossible to guess, so a fast hash is enough here.
 * Passwords need a slow one such as scrypt, because people choose guessable ones.
 */
export function createToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashToken(token) };
}

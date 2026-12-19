// What an auth form shows after a failed submit.
export type AuthFormState = {
  error?: string;
  fieldErrors?: Partial<Record<"name" | "email" | "password", string[]>>;
  // React resets the form after its action runs, so typed values are handed back
  // as defaults. Never put the password in here.
  values?: { name?: string; email?: string };
};

// `status` is undefined when the request never reached the server.
export function requestErrorMessage(status?: number) {
  if (status === undefined) {
    return "Couldn't reach BookNest. Check your connection and try again.";
  }
  if (status === 429) {
    return "Too many attempts. Wait a few seconds and try again.";
  }
  return "Something went wrong on our side. Please try again.";
}

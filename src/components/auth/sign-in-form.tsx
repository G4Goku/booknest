"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { z } from "zod";

import {
  requestErrorMessage,
  type AuthFormState,
} from "@/components/auth/auth-form-state";
import { FormField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import { authClient } from "@/lib/auth-client";
import { signInSchema } from "@/lib/validations/auth";

type SignInFormProps = {
  /** Fills in the email and locks it. Used by invitations. */
  email?: string;
  /** Where to go afterwards. Never take this from the address bar. */
  redirectTo?: string;
};

export function SignInForm({
  email,
  redirectTo = "/dashboard",
}: SignInFormProps) {
  const router = useRouter();

  async function signIn(
    _previous: AuthFormState,
    formData: FormData,
  ): Promise<AuthFormState> {
    const values = { email: String(formData.get("email") ?? "") };
    const parsed = signInSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) {
      return { values, fieldErrors: z.flattenError(parsed.error).fieldErrors };
    }

    try {
      const { error } = await authClient.signIn.email(parsed.data);
      if (error?.code === "INVALID_EMAIL_OR_PASSWORD") {
        // Don't say which one is wrong: that would reveal who has an account.
        return { values, error: "Wrong email or password." };
      }
      if (error) return { values, error: requestErrorMessage(error.status) };
    } catch {
      return { values, error: requestErrorMessage() };
    }

    // requireMembership() sends users without a business on to /onboarding.
    router.replace(redirectTo);
    router.refresh();
    return { values };
  }

  const [state, formAction] = useActionState(signIn, {});

  return (
    <form action={formAction} noValidate className="grid gap-4">
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        defaultValue={email ?? state.values?.email}
        readOnly={email !== undefined}
        className="read-only:bg-muted"
        errors={state.fieldErrors?.email}
      />
      <FormField
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        errors={state.fieldErrors?.password}
      />
      <SubmitButton pendingText="Signing in…">Sign in</SubmitButton>
    </form>
  );
}

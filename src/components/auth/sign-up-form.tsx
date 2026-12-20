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
import { signUpSchema } from "@/lib/validations/auth";

type SignUpFormProps = {
  /** Fills in the email and locks it. Used by invitations. */
  email?: string;
  /** Where to go afterwards. Never take this from the address bar. */
  redirectTo?: string;
};

export function SignUpForm({
  email,
  redirectTo = "/onboarding",
}: SignUpFormProps) {
  const router = useRouter();

  async function signUp(
    _previous: AuthFormState,
    formData: FormData,
  ): Promise<AuthFormState> {
    const values = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
    };
    const parsed = signUpSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) {
      return { values, fieldErrors: z.flattenError(parsed.error).fieldErrors };
    }

    try {
      const { error } = await authClient.signUp.email(parsed.data);
      if (error?.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
        return {
          values,
          fieldErrors: {
            email: [
              "An account with this email already exists. Sign in instead.",
            ],
          },
        };
      }
      if (error) return { values, error: requestErrorMessage(error.status) };
    } catch {
      return { values, error: requestErrorMessage() };
    }

    router.replace(redirectTo);
    router.refresh();
    return { values };
  }

  const [state, formAction] = useActionState(signUp, {});

  return (
    <form action={formAction} noValidate className="grid gap-4">
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <FormField
        name="name"
        label="Your name"
        autoComplete="name"
        defaultValue={state.values?.name}
        errors={state.fieldErrors?.name}
      />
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
        autoComplete="new-password"
        hint="At least 8 characters"
        errors={state.fieldErrors?.password}
      />
      <SubmitButton pendingText="Creating account…">
        Create account
      </SubmitButton>
    </form>
  );
}

"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

type SubmitButtonProps = Pick<
  ComponentProps<typeof Button>,
  "children" | "className" | "variant"
> & { pendingText: string };

// useFormStatus reads the nearest parent <form>, so it only works in a component
// rendered inside the form, not in the component that renders the form itself.
export function SubmitButton({
  children,
  className = "w-full",
  pendingText,
  variant,
}: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      size="lg"
      variant={variant}
      className={className}
      disabled={pending}
    >
      {pending ? pendingText : children}
    </Button>
  );
}

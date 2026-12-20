import type { ComponentProps, ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FieldProps = {
  name: string;
  label: string;
  hint?: ReactNode;
  errors?: string[];
};

type FieldShellProps = FieldProps & {
  children: (control: {
    id: string;
    name: string;
    "aria-invalid"?: true;
    "aria-describedby"?: string;
  }) => ReactNode;
};

// Label, control and message, linked so screen readers announce the hint or error.
export function FieldShell({
  name,
  label,
  hint,
  errors,
  children,
}: FieldShellProps) {
  const error = errors?.[0];
  const messageId = `${name}-message`;

  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={name}>{label}</Label>
      {children({
        id: name,
        name,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error || hint ? messageId : undefined,
      })}
      {error ? (
        <p id={messageId} className="text-sm text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type FormFieldProps = Omit<ComponentProps<"input">, "id" | "name"> & FieldProps;

/** A labelled text input. */
export function FormField({
  name,
  label,
  hint,
  errors,
  ...inputProps
}: FormFieldProps) {
  return (
    <FieldShell name={name} label={label} hint={hint} errors={errors}>
      {(control) => <Input {...control} {...inputProps} />}
    </FieldShell>
  );
}

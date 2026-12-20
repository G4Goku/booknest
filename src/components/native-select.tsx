import type { ComponentProps } from "react";

type NativeSelectProps = Omit<ComponentProps<"select">, "defaultValue"> & {
  defaultValue: string;
};

/** The browser's own dropdown: works in plain forms and is easy to use on phones. */
export function NativeSelect({ defaultValue, ...props }: NativeSelectProps) {
  return (
    <select
      {...props}
      // React doesn't restore a <select> after it resets the form, so remount it
      // when the value to show changes.
      key={defaultValue}
      defaultValue={defaultValue}
      className="h-8 w-full rounded-lg border border-input bg-background px-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm"
    />
  );
}

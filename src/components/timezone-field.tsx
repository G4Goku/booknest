import { FieldShell } from "@/components/form-field";

type TimezoneFieldProps = {
  timezones: readonly string[];
  value: string;
  hint: string;
  errors?: string[];
};

export function TimezoneField({
  timezones,
  value,
  hint,
  errors,
}: TimezoneFieldProps) {
  return (
    <FieldShell name="timezone" label="Time zone" hint={hint} errors={errors}>
      {(control) => (
        <select
          {...control}
          // React doesn't restore a <select> after it resets the form, so
          // remount it when the value to show changes.
          key={value}
          defaultValue={value}
          className="h-8 w-full rounded-lg border border-input bg-background px-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm"
        >
          {timezones.map((zone) => (
            <option key={zone} value={zone}>
              {zone.replaceAll("_", " ")}
            </option>
          ))}
        </select>
      )}
    </FieldShell>
  );
}

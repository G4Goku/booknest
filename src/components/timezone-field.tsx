import { FieldShell } from "@/components/form-field";
import { NativeSelect } from "@/components/native-select";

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
        <NativeSelect {...control} defaultValue={value}>
          {timezones.map((zone) => (
            <option key={zone} value={zone}>
              {zone.replaceAll("_", " ")}
            </option>
          ))}
        </NativeSelect>
      )}
    </FieldShell>
  );
}

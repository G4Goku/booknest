/** Reads the named text fields from a form. A missing field becomes "". */
export function readFields<Field extends string>(
  formData: FormData,
  fields: readonly Field[],
) {
  return Object.fromEntries(
    fields.map((field) => [field, String(formData.get(field) ?? "")]),
  ) as Record<Field, string>;
}

import { ChoiceLink } from "@/components/booking/choice-link";
import { ANY_STAFF } from "@/lib/validations/booking";
import type { listBookableStaff } from "@/server/queries/bookable-staff";

type StaffPickerProps = {
  staff: Awaited<ReturnType<typeof listBookableStaff>>;
  selected: string;
  hrefFor: (staffId: string) => string;
};

export function StaffPicker({ staff, selected, hrefFor }: StaffPickerProps) {
  const options = [{ id: ANY_STAFF, displayName: "Anyone" }, ...staff];

  return (
    <section className="grid gap-3">
      <h2 className="text-lg font-semibold tracking-tight">Who with?</h2>
      {staff.length === 1 ? (
        <p className="wrap-anywhere">{staff[0].displayName}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {options.map(({ id, displayName }) => (
            <li key={id}>
              <ChoiceLink
                href={hrefFor(id)}
                isSelected={id === selected}
                className="wrap-anywhere"
              >
                {displayName}
              </ChoiceLink>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

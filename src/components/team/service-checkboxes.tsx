import Link from "next/link";

type ServiceCheckboxesProps = {
  services: { id: string; name: string; isActive: boolean }[];
  selected: string[];
  error?: string;
};

// <fieldset> and <legend> tell screen readers what the group of checkboxes is for.
export function ServiceCheckboxes({
  services,
  selected,
  error,
}: ServiceCheckboxesProps) {
  return (
    <fieldset>
      <legend className="font-medium">Services</legend>
      {services.length > 0 ? (
        <>
          <p className="text-sm text-muted-foreground">
            Customers can only book them for the services you tick.
          </p>
          <div className="mt-3 grid gap-3">
            {services.map((service) => (
              <label key={service.id} className="flex items-start gap-3">
                <input
                  type="checkbox"
                  name="serviceIds"
                  value={service.id}
                  defaultChecked={selected.includes(service.id)}
                  className="mt-1 size-4 accent-primary"
                />
                <span>
                  {service.name}
                  {!service.isActive && (
                    <span className="text-muted-foreground"> (inactive)</span>
                  )}
                </span>
              </label>
            ))}
          </div>
        </>
      ) : (
        <p className="mt-1 text-muted-foreground">
          You don&apos;t have any services yet.{" "}
          <Link href="/services/new" className="underline underline-offset-4">
            Add one
          </Link>{" "}
          to choose who does it.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}

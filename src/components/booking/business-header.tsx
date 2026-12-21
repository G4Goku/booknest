import { ContactDetails } from "@/components/booking/contact-details";
import type { getPublicBusiness } from "@/server/queries/public";

type Business = NonNullable<Awaited<ReturnType<typeof getPublicBusiness>>>;

export function BusinessHeader({ business }: { business: Business }) {
  const { name, description, address, phone } = business;

  return (
    <header className="grid gap-4">
      <h1 className="text-3xl font-semibold tracking-tight text-balance wrap-anywhere sm:text-4xl">
        {name}
      </h1>
      {description && (
        // pre-line keeps the line breaks the owner typed.
        <p className="max-w-prose wrap-anywhere whitespace-pre-line">
          {description}
        </p>
      )}
      <ContactDetails address={address} phone={phone} />
    </header>
  );
}

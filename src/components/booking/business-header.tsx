import { MapPin, Phone } from "lucide-react";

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
      {(address || phone) && (
        <address className="grid gap-2 text-muted-foreground not-italic [&_svg]:mt-1 [&_svg]:size-4 [&_svg]:shrink-0">
          {address && (
            <p className="flex gap-2">
              <MapPin aria-hidden />
              <span className="min-w-0 wrap-anywhere">{address}</span>
            </p>
          )}
          {phone && (
            <p className="flex gap-2">
              <Phone aria-hidden />
              <a
                // Phones dial the digits; spaces and brackets are only for reading.
                href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                className="underline underline-offset-4"
              >
                {phone}
              </a>
            </p>
          )}
        </address>
      )}
    </header>
  );
}

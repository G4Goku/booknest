import { MapPin, Phone } from "lucide-react";

export function ContactDetails({
  address,
  phone,
}: {
  address: string | null;
  phone: string | null;
}) {
  if (!address && !phone) return null;

  return (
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
  );
}

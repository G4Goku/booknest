import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  pixelBasedPreset,
  Preview,
  Tailwind,
  Text,
} from "react-email";

export type BookingEmailKind = "confirmed" | "rescheduled" | "cancelled";

type BookingEmailProps = {
  kind: BookingEmailKind;
  customerName: string;
  businessName: string;
  serviceName: string;
  staffName: string;
  /** Already in the business's time zone, such as "Thursday 24 December, 4:00 pm". */
  when: string;
  timeZone: string;
  price: string;
  address: string | null;
  phone: string | null;
  cancelReason: string | null;
  /** The private link, or the booking page once the booking is cancelled. */
  actionUrl: string;
};

const HEADINGS: Record<BookingEmailKind, string> = {
  confirmed: "You're booked",
  rescheduled: "Your booking has moved",
  cancelled: "Your booking is cancelled",
};

export function BookingEmail({
  kind,
  customerName,
  businessName,
  serviceName,
  staffName,
  when,
  timeZone,
  price,
  address,
  phone,
  cancelReason,
  actionUrl,
}: BookingEmailProps) {
  const isCancelled = kind === "cancelled";
  const details = [
    ["When", `${when} (${timeZone} time)`],
    ["Service", `${serviceName} with ${staffName}`],
    ["Price", price],
    ["Where", address],
    ["Phone", phone],
    ["Reason", cancelReason],
  ].filter(([, value]) => value);

  return (
    <Html lang="en">
      <Tailwind config={{ presets: [pixelBasedPreset] }}>
        <Head />
        <Preview>{`${serviceName}, ${when}`}</Preview>
        <Body className="bg-white font-sans text-neutral-900">
          <Container className="mx-auto max-w-[480px] p-6">
            <Text className="m-0 text-[18px] font-semibold">
              {businessName}
            </Text>
            <Heading className="mt-8 mb-4 text-[24px] leading-[32px] font-semibold">
              {HEADINGS[kind]}
            </Heading>
            <Text className="text-[16px] leading-[24px]">
              Hi {customerName},{" "}
              {isCancelled
                ? "this booking won't go ahead."
                : "we look forward to seeing you."}
            </Text>
            {details.map(([label, value]) => (
              <Text key={label} className="m-0 text-[16px] leading-[28px]">
                <span className="text-neutral-600">{label}:</span> {value}
              </Text>
            ))}
            <Button
              href={actionUrl}
              className="my-6 rounded-[8px] bg-neutral-900 px-5 py-3 text-[16px] font-medium text-white"
            >
              {isCancelled ? "Book again" : "Change or cancel"}
            </Button>
            {!isCancelled && (
              <Text className="text-[14px] leading-[22px] text-neutral-600">
                Anyone with this link can change your booking, so keep this
                email to yourself. If the button doesn&apos;t open, copy the
                link into your browser:
                <br />
                <Link href={actionUrl} className="break-all text-neutral-900">
                  {actionUrl}
                </Link>
              </Text>
            )}
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}

// `npm run email:dev` needs a default export, and shows it with these values.
BookingEmail.PreviewProps = {
  kind: "confirmed",
  customerName: "Priya",
  businessName: "Glow Salon",
  serviceName: "Haircut",
  staffName: "Asha",
  when: "Thursday 24 December, 4:00 pm",
  timeZone: "Asia/Kolkata",
  price: "₹500",
  address: "12 Car Street, Madurai",
  phone: "+91 98765 43210",
  cancelReason: null,
  actionUrl: "http://localhost:3000/manage/example-token",
} satisfies BookingEmailProps;

export default BookingEmail;

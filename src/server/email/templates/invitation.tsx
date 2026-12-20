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

type InvitationEmailProps = {
  businessName: string;
  inviterName: string;
  role: "admin" | "staff";
  acceptUrl: string;
  expiresInDays: number;
};

// This runs on the server only and becomes plain HTML, so hooks, onClick and
// "use client" don't work here. <Tailwind> turns the classes into inline styles,
// because many email apps ignore stylesheets.
export function InvitationEmail({
  businessName,
  inviterName,
  role,
  acceptUrl,
  expiresInDays,
}: InvitationEmailProps) {
  return (
    <Html lang="en">
      <Tailwind config={{ presets: [pixelBasedPreset] }}>
        <Head />
        {/* The grey text inboxes show after the subject. */}
        <Preview>{`${inviterName} invited you to join the team.`}</Preview>
        <Body className="bg-white font-sans text-neutral-900">
          <Container className="mx-auto max-w-[480px] p-6">
            <Text className="m-0 text-[18px] font-semibold">BookNest</Text>
            <Heading className="mt-8 mb-4 text-[24px] leading-[32px] font-semibold">
              Join {businessName}
            </Heading>
            <Text className="text-[16px] leading-[24px]">
              {inviterName} invited you to join {businessName} on BookNest{" "}
              {role === "admin"
                ? "as an admin. You'll be able to manage services, the team and all bookings."
                : "as a member of staff. You'll be able to see your bookings and set your working hours."}
            </Text>
            <Button
              href={acceptUrl}
              className="my-4 rounded-[8px] bg-neutral-900 px-5 py-3 text-[16px] font-medium text-white"
            >
              Accept invitation
            </Button>
            <Text className="text-[14px] leading-[22px] text-neutral-600">
              The button works once, for {expiresInDays} days. If it
              doesn&apos;t open, copy this link into your browser:
              <br />
              <Link href={acceptUrl} className="break-all text-neutral-900">
                {acceptUrl}
              </Link>
            </Text>
            <Text className="text-[14px] leading-[22px] text-neutral-600">
              Not expecting this? You can ignore it. Nothing happens unless you
              accept.
            </Text>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}

// `npm run email:dev` needs a default export, and shows it with these values.
InvitationEmail.PreviewProps = {
  businessName: "Glow Salon",
  inviterName: "Asha",
  role: "staff",
  acceptUrl: "http://localhost:3000/invite/example-token",
  expiresInDays: 7,
} satisfies InvitationEmailProps;

export default InvitationEmail;

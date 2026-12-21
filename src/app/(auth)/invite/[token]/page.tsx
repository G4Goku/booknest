import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { SignInForm } from "@/components/auth/sign-in-form";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { InviteCard } from "@/components/invite/invite-card";
import { SubmitButton } from "@/components/submit-button";
import { buttonVariants } from "@/components/ui/button";
import { signOutToInvitation } from "@/server/actions/auth";
import { acceptInvitation } from "@/server/actions/invitations";
import { getInvitation } from "@/server/queries/invitations";
import { getMembershipWithBusiness, getSession } from "@/server/session";

export const metadata: Metadata = {
  title: "Join your team",
  // Like /manage, the address is a secret.
  robots: { index: false },
  referrer: "no-referrer",
};

// Opening this page changes nothing. Email apps often open links to scan them, so
// accepting on a page load would use up invitations nobody has read.
export default async function InvitePage({
  params,
}: PageProps<"/invite/[token]">) {
  const { token } = await params;
  const [invitation, session] = await Promise.all([
    getInvitation(token),
    getSession(),
  ]);

  if (!invitation) {
    return (
      <InviteCard
        title="This link doesn't work"
        description="If you were invited more than once, open the newest email. Otherwise, ask for a new invitation."
      />
    );
  }

  const { businessName, email, role, hasAccount } = invitation;
  const membership =
    session && (await getMembershipWithBusiness(session.user.id));

  if (invitation.isAccepted) {
    if (membership?.businessId === invitation.businessId) {
      redirect("/dashboard");
    }
    return (
      <InviteCard
        title="This invitation was already used"
        description={`If you joined ${businessName} with it, sign in to continue.`}
      >
        <Link href="/sign-in" className={buttonVariants({ size: "lg" })}>
          Sign in
        </Link>
      </InviteCard>
    );
  }

  if (invitation.isExpired) {
    return (
      <InviteCard
        title="This invitation has expired"
        description={`Ask ${businessName} to invite you again.`}
      />
    );
  }

  if (!session) {
    // Telling this visitor whether the address has an account is fine: the link
    // was only sent to that address.
    const Form = hasAccount ? SignInForm : SignUpForm;
    return (
      <InviteCard
        title={`Join ${businessName}`}
        description={
          hasAccount
            ? "Sign in to accept your invitation."
            : "Create an account to accept your invitation."
        }
      >
        <Form email={email} redirectTo={`/invite/${token}`} />
      </InviteCard>
    );
  }

  if (session.user.email !== email) {
    return (
      <InviteCard
        title="This invitation is for someone else"
        description={`It was sent to ${email}, and you're signed in as ${session.user.email}.`}
      >
        <form action={signOutToInvitation.bind(null, token)}>
          <SubmitButton pendingText="Signing out…">
            Use another account
          </SubmitButton>
        </form>
      </InviteCard>
    );
  }

  if (membership) {
    return (
      <InviteCard
        title={`You can't join ${businessName}`}
        description={`Your account already belongs to ${membership.business.name}, and an account can only be in one business. Ask ${businessName} to invite a different email address.`}
      >
        <Link href="/dashboard" className={buttonVariants({ size: "lg" })}>
          Go to your dashboard
        </Link>
      </InviteCard>
    );
  }

  return (
    <InviteCard
      title={`Join ${businessName}`}
      description={
        role === "admin"
          ? "You'll join as an admin, so you can manage services, the team and all bookings."
          : "You'll join as a member of staff, so you can see your bookings and set your working hours."
      }
    >
      <form action={acceptInvitation.bind(null, token)}>
        <SubmitButton pendingText="Joining…">Accept invitation</SubmitButton>
      </form>
    </InviteCard>
  );
}

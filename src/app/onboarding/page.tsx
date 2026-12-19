import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { OnboardingForm } from "@/components/onboarding/onboarding-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { env } from "@/env";
import { DEFAULT_TIMEZONE, TIMEZONES } from "@/lib/timezones";
import { getMembershipWithBusiness, requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Set up your business · BookNest" };

export default async function OnboardingPage() {
  const user = await requireUser();
  if (await getMembershipWithBusiness(user.id)) redirect("/dashboard");

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-muted/40 p-6">
      <p className="text-xl font-semibold tracking-tight">BookNest</p>
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>
            <h1>Set up your business</h1>
          </CardTitle>
          <CardDescription>
            You can change these details later in settings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OnboardingForm
            linkPrefix={`${new URL(env.NEXT_PUBLIC_APP_URL).host}/b/`}
            timezones={TIMEZONES}
            defaultTimezone={DEFAULT_TIMEZONE}
          />
        </CardContent>
      </Card>
    </main>
  );
}

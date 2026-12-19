import type { Metadata } from "next";
import Link from "next/link";

import { SignInForm } from "@/components/auth/sign-in-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { redirectIfSignedIn } from "@/server/session";

export const metadata: Metadata = { title: "Sign in · BookNest" };

export default async function SignInPage() {
  await redirectIfSignedIn();

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Sign in</h1>
        </CardTitle>
        <CardDescription>Welcome back to BookNest.</CardDescription>
      </CardHeader>
      <CardContent>
        <SignInForm />
      </CardContent>
      <CardFooter className="justify-center gap-1">
        New to BookNest?
        <Link
          href="/sign-up"
          className="font-medium underline underline-offset-4"
        >
          Create an account
        </Link>
      </CardFooter>
    </Card>
  );
}

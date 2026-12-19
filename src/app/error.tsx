"use client"; // Error boundaries only work in Client Components

import { ErrorMessage, type ErrorPageProps } from "@/components/error-message";

// Catches what the group-level error pages can't: errors in a group's own layout,
// such as the dashboard layout failing because the database is down.
export default function ErrorPage(props: ErrorPageProps) {
  return (
    <main className="flex flex-1 flex-col">
      <ErrorMessage {...props} />
    </main>
  );
}

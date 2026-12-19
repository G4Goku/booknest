"use client"; // Error boundaries only work in Client Components

import { ErrorMessage, type ErrorPageProps } from "@/components/error-message";

// Replaces only the page, so the sidebar stays usable when one page breaks.
export default function DashboardErrorPage(props: ErrorPageProps) {
  return <ErrorMessage {...props} />;
}

import Link from "next/link";

import { StatusMessage } from "@/components/status-message";
import { buttonVariants } from "@/components/ui/button";

// Shown when a dashboard page calls notFound(): a record that doesn't exist, one
// that belongs to another business, or a page this role may not open. The message is
// the same for all three on purpose.
export default function DashboardNotFoundPage() {
  return (
    <StatusMessage
      title="Page not found"
      description="It may have been removed, or you may not have access to it."
    >
      <Link href="/dashboard" className={buttonVariants({ size: "lg" })}>
        Go to the dashboard
      </Link>
    </StatusMessage>
  );
}

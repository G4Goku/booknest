import Link from "next/link";

import { StatusMessage } from "@/components/status-message";
import { buttonVariants } from "@/components/ui/button";

// Shown for addresses that match no route.
export default function NotFoundPage() {
  return (
    <main className="flex flex-1 flex-col">
      <StatusMessage
        title="Page not found"
        description="Check the address, or go back to the home page."
      >
        <Link href="/" className={buttonVariants({ size: "lg" })}>
          Go to the home page
        </Link>
      </StatusMessage>
    </main>
  );
}

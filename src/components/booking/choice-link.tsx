import { cn } from "cn";
import Link from "next/link";
import type { ReactNode } from "react";

/** One option in a booking step. Choosing it changes the address, not any state. */
export function ChoiceLink({
  href,
  isSelected,
  className,
  children,
}: {
  href: string;
  isSelected: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      // Stay where you are: the default can jump to the top of the page.
      scroll={false}
      aria-current={isSelected ? "true" : undefined}
      className={cn(
        "flex min-h-11 items-center justify-center rounded-lg border px-4 py-2 text-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        isSelected
          ? "border-primary bg-primary text-primary-foreground"
          : "hover:bg-muted",
        className,
      )}
    >
      {children}
    </Link>
  );
}

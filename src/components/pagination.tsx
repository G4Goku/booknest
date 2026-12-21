import { cn } from "cn";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

type PaginationProps = {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
};

export function Pagination({ page, pageCount, hrefFor }: PaginationProps) {
  if (pageCount <= 1) return null;
  const className = cn(buttonVariants({ variant: "outline", size: "lg" }));

  return (
    <nav aria-label="Pages" className="flex items-center gap-4">
      {page > 1 && (
        <Link href={hrefFor(page - 1)} className={className}>
          Previous
        </Link>
      )}
      <span className="text-muted-foreground tabular-nums">
        Page {page} of {pageCount}
      </span>
      {page < pageCount && (
        <Link href={hrefFor(page + 1)} className={className}>
          Next
        </Link>
      )}
    </nav>
  );
}

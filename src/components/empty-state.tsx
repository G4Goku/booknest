import type { ReactNode } from "react";

/** The box shown where a list would be when there is nothing in it. */
export function EmptyState({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed p-10 text-center">
      <p className="font-medium">{title}</p>
      {children && <p className="mt-1 text-muted-foreground">{children}</p>}
    </div>
  );
}

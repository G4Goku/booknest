import type { ReactNode } from "react";

/** Centred message for not-found and error pages. `children` is what to do next, if anything. */
export function StatusMessage({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 py-16 text-center">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 max-w-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}

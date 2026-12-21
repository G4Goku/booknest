import type { ReactNode } from "react";

/** A message at the top of a page about what just happened. */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="rounded-lg bg-muted px-4 py-3">
      {children}
    </div>
  );
}

export function TakenNotice({ time }: { time: string }) {
  return (
    <Notice>
      <strong>{time} isn&apos;t free any more.</strong> Please choose another
      time.
    </Notice>
  );
}

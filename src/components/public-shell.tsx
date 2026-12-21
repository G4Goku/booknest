import Link from "next/link";
import type { ReactNode } from "react";

/** The frame around every page customers see. */
export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 py-10 sm:py-16">
        {children}
      </main>
      <footer className="border-t px-5 py-6 text-center text-sm text-muted-foreground">
        Online booking by{" "}
        <Link href="/" className="underline underline-offset-4">
          BookNest
        </Link>
      </footer>
    </>
  );
}

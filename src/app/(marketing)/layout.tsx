import { Anek_Latin } from "next/font/google";
import Link from "next/link";

// next/font downloads the font at build time and serves it from our own site, so
// visitors' browsers never contact Google.
const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"] });

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <div
      className={`${anek.className} flex flex-1 flex-col bg-leaf text-lg text-bottle`}
    >
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link
          href="/"
          className="rounded-sm text-2xl font-bold font-stretch-semi-condensed outline-none focus-visible:ring-3 focus-visible:ring-rani"
        >
          BookNest
        </Link>
        <Link
          href="/sign-in"
          className="rounded-sm font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-rani"
        >
          Sign in
        </Link>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}

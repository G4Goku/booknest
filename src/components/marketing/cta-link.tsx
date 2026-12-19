import Link from "next/link";

export function CtaLink({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/sign-up"
      className={`inline-flex items-center rounded-md bg-rani px-6 py-3.5 text-lg font-semibold text-white outline-none hover:bg-[#a3134c] focus-visible:ring-3 focus-visible:ring-rani focus-visible:ring-offset-3 ${className}`}
    >
      Create your booking page
    </Link>
  );
}

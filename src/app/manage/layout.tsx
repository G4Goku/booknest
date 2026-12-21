import type { Metadata } from "next";

import { PublicShell } from "@/components/public-shell";

export const metadata: Metadata = {
  title: "Your booking",
  // The address is a secret. Keep it out of search engines, and don't tell other
  // sites where a visitor came from.
  robots: { index: false },
  referrer: "no-referrer",
};

export default function ManageLayout({ children }: LayoutProps<"/manage">) {
  return <PublicShell>{children}</PublicShell>;
}

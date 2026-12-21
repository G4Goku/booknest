import { PublicShell } from "@/components/public-shell";

export default function PublicLayout({ children }: LayoutProps<"/b">) {
  return <PublicShell>{children}</PublicShell>;
}

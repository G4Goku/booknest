import Link from "next/link";

export default function PublicLayout({ children }: LayoutProps<"/b">) {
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

// Next.js shows this while a dashboard page loads its data. It becomes the fallback
// of a <Suspense> boundary around the page, so the sidebar stays visible.
export default function DashboardLoading() {
  return (
    <div role="status" className="animate-pulse motion-reduce:animate-none">
      <span className="sr-only">Loading…</span>
      <div className="h-8 w-40 rounded-md bg-muted" />
      <div className="mt-3 h-4 w-64 max-w-full rounded-md bg-muted" />
      <div className="mt-8 h-40 rounded-xl bg-muted" />
    </div>
  );
}

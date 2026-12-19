import { Sidebar } from "@/components/dashboard/sidebar";
import { requireMembership } from "@/server/session";

// Wraps every page in the (dashboard) group. It calls requireMembership() to get
// the sidebar's data, not to protect the pages: a layout doesn't run again when you
// move between its pages, so each page must make its own check.
export default async function DashboardLayout({ children }: LayoutProps<"/">) {
  const { user, membership, business } = await requireMembership();

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <Sidebar
        businessName={business.name}
        role={membership.role}
        user={{ name: user.name, email: user.email }}
      />
      <main className="min-w-0 flex-1 p-6">{children}</main>
    </div>
  );
}

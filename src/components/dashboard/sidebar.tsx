import { navItemsFor } from "@/components/dashboard/nav-items";
import { NavLink } from "@/components/dashboard/nav-link";
import { UserMenu } from "@/components/dashboard/user-menu";
import type { MemberRole } from "@/server/session";

type SidebarProps = {
  businessName: string;
  role: MemberRole;
  user: { name: string; email: string };
};

// A top bar with a scrolling menu on phones, a fixed column from `md` up.
export function Sidebar({ businessName, role, user }: SidebarProps) {
  return (
    <aside className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b bg-sidebar p-3 md:sticky md:top-0 md:flex md:h-svh md:w-60 md:shrink-0 md:flex-col md:items-stretch md:border-r md:border-b-0">
      <p className="truncate px-3 py-2 font-semibold tracking-tight">
        {businessName}
      </p>
      <nav
        aria-label="Dashboard"
        className="order-last col-span-2 overflow-x-auto md:order-none md:flex-1 md:overflow-y-auto"
      >
        <ul className="flex gap-1 p-1 md:flex-col">
          {navItemsFor(role).map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <NavLink href={href}>
                <Icon aria-hidden />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <UserMenu name={user.name} email={user.email} />
    </aside>
  );
}

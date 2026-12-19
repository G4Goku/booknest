import {
  CalendarDays,
  ChartColumn,
  ClipboardList,
  Contact,
  LayoutDashboard,
  Scissors,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { MemberRole } from "@/server/session";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Roles that see the link. Left out means everyone. */
  roles?: readonly MemberRole[];
};

const MANAGERS = ["owner", "admin"] as const;

const NAV_ITEMS: readonly NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/bookings", label: "Bookings", icon: ClipboardList },
  { href: "/services", label: "Services", icon: Scissors },
  { href: "/team", label: "Team", icon: Users, roles: MANAGERS },
  { href: "/customers", label: "Customers", icon: Contact },
  {
    href: "/analytics",
    label: "Analytics",
    icon: ChartColumn,
    roles: MANAGERS,
  },
  { href: "/settings", label: "Settings", icon: Settings, roles: MANAGERS },
];

/**
 * Links to show for a role. This only tidies the menu: each page must still call
 * requireMembership({ roles }), because anyone can type an address.
 */
export function navItemsFor(role: MemberRole) {
  return NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role));
}

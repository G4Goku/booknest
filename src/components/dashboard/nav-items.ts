import {
  CalendarDays,
  ChartColumn,
  ClipboardList,
  Clock,
  Contact,
  LayoutDashboard,
  Scissors,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

import { MANAGER_ROLES } from "@/lib/roles";
import type { MemberRole } from "@/server/session";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Roles that see the link. Left out means everyone. */
  roles?: readonly MemberRole[];
};

const NAV_ITEMS: readonly NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/bookings", label: "Bookings", icon: ClipboardList },
  {
    href: "/availability",
    label: "My availability",
    icon: Clock,
    // Owners and admins edit everyone's, their own included, under Team.
    roles: ["staff"],
  },
  { href: "/services", label: "Services", icon: Scissors },
  { href: "/team", label: "Team", icon: Users, roles: MANAGER_ROLES },
  { href: "/customers", label: "Customers", icon: Contact },
  {
    href: "/analytics",
    label: "Analytics",
    icon: ChartColumn,
    roles: MANAGER_ROLES,
  },
  {
    href: "/settings",
    label: "Settings",
    icon: Settings,
    roles: MANAGER_ROLES,
  },
];

/**
 * Links to show for a role. This only tidies the menu: each page must still call
 * requireMembership({ roles }), because anyone can type an address.
 */
export function navItemsFor(role: MemberRole) {
  return NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role));
}

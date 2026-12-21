/** Roles that can manage the whole business. Staff only see their own work. */
export const MANAGER_ROLES = ["owner", "admin"] as const;

/** Roles someone can be invited with. A business has one owner, who can't be invited. */
export const INVITABLE_ROLES = ["staff", "admin"] as const;

export const ROLE_LABELS = {
  owner: "Owner",
  admin: "Admin",
  staff: "Staff",
} as const;

export function isManager(role: keyof typeof ROLE_LABELS) {
  return MANAGER_ROLES.some((managerRole) => managerRole === role);
}

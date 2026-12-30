export type UserRole =
  | "Wedding Owner"
  | "Family Administrator"
  | "Family Member"
  | "Guest"
  | "Vendor";

export function canManageOperations(role: UserRole): boolean {
  return role === "Wedding Owner" || role === "Family Administrator";
}

export function canContribute(role: UserRole): boolean {
  return (
    role === "Wedding Owner" ||
    role === "Family Administrator" ||
    role === "Family Member"
  );
}

export function isOwner(role: UserRole): boolean {
  return role === "Wedding Owner";
}

export function canViewFinances(role: UserRole): boolean {
  return role === "Wedding Owner" || role === "Family Administrator";
}

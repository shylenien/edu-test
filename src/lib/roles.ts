export type AppRole = "ADMIN" | "VIEWER";

export function isAdminRole(role?: AppRole | string | null): boolean {
  return role === "ADMIN";
}

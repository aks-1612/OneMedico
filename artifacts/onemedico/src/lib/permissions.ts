export type Role = "admin" | "doctor" | "nurse" | "patient";

export const ROUTE_ACCESS: Record<string, Role[]> = {
  "/dashboard": ["admin", "doctor", "nurse", "patient"],
  "/patients": ["admin", "doctor", "nurse"],
  "/medicines": ["admin", "doctor", "nurse", "patient"],
  "/health-records": ["admin", "doctor", "nurse", "patient"],
  "/appointments": ["admin", "doctor", "nurse", "patient"],
  "/emergency-info": ["admin", "doctor", "patient"],
};

export function canAccess(path: string, role: string | undefined): boolean {
  if (!role) return false;
  const allowed = ROUTE_ACCESS[path];
  if (!allowed) return true;
  return allowed.includes(role as Role);
}

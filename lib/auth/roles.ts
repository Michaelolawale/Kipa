// Role rules shared by the navigation and the page guard.
// The database enforces the same rules (see supabase/migrations/002_auth_rbac.sql).

export type Role = "ministry" | "school_admin" | "teacher";
export type PageKey = "overview" | "priority" | "schools" | "retention" | "textbooks" | "impact" | "learning";

export const NAV: { key: PageKey; href: string; label: string }[] = [
  { key: "overview", href: "/dashboard", label: "Overview" },
  { key: "priority", href: "/priority", label: "Priority Intelligence" },
  { key: "schools", href: "/schools", label: "Schools" },
  { key: "retention", href: "/retention", label: "Retention" },
  { key: "textbooks", href: "/textbooks", label: "Textbook Exchange" },
  { key: "impact", href: "/impact", label: "Impact" },
  { key: "learning", href: "/learning", label: "Sustainability Hub" },
];

const ACCESS: Record<Role, PageKey[]> = {
  ministry: ["overview", "priority", "schools", "retention", "textbooks", "impact", "learning"],
  school_admin: ["overview", "schools", "retention", "textbooks", "impact", "learning"],
  teacher: ["overview", "retention", "learning"],
};

export const ROLE_LABEL: Record<Role, string> = {
  ministry: "Ministry",
  school_admin: "School administrator",
  teacher: "Teacher",
};

export function canView(role: Role, page: PageKey): boolean {
  return ACCESS[role].includes(page);
}

export function pageForPath(path: string): PageKey {
  return NAV.find((n) => n.href === path)?.key ?? "overview";
}

// Only the ministry registers new schools; school admins add students to their own school.
export function canManageSchools(role: Role): boolean {
  return role === "ministry";
}

export function canRegisterStudents(role: Role): boolean {
  return role !== "teacher";
}

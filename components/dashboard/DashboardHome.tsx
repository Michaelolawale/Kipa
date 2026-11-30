"use client";

import { useAuth } from "@/components/auth/AuthGate";
import MinistryHome from "@/components/ministry/MinistryHome";
import SchoolPortal from "@/components/portals/SchoolPortal";
import TeacherPortal from "@/components/portals/TeacherPortal";
import type { RankedRegion } from "@/lib/ministry/recommend";

export default function DashboardHome({ rankings }: { rankings: RankedRegion[] }) {
  const { profile } = useAuth();

  if (profile.role === "school_admin") return <SchoolPortal />;
  if (profile.role === "teacher") return <TeacherPortal />;
  return <MinistryHome rankings={rankings} />;
}

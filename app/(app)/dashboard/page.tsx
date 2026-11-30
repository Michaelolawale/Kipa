import ranking from "@/public/data/pri_ranking.json";
import DashboardHome from "@/components/dashboard/DashboardHome";

export default function DashboardPage() {
  return <DashboardHome rankings={ranking.countries} />;
}

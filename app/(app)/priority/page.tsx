import ranking from "@/public/data/pri_ranking.json";
import PriorityView, { type PriorityCountry } from "@/components/priority/PriorityView";

export default function PriorityPage() {
  return (
    <PriorityView
      countries={ranking.countries as PriorityCountry[]}
      weights={ranking.weights}
      basis={ranking.basis}
    />
  );
}

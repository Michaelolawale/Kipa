// Turns the priority ranking into proposed responses. Simple, visible rules,
// so every proposal can say why it was made.

export type ResponseKey = "expand_access" | "transition_support" | "teacher_support";

export const RESPONSES: Record<ResponseKey, { label: string; solves: string }> = {
  expand_access: {
    label: "Expand school access",
    solves:
      "Brings children who are out of school back toward a school place. Reused textbooks can equip new places, so existing books are moved instead of new ones being bought.",
  },
  transition_support: {
    label: "Keep students moving from primary to secondary",
    solves:
      "Targets the stage where enrolment falls away most. Keeping students in school after primary uses the classrooms and textbooks already in place for longer.",
  },
  teacher_support: {
    label: "Teacher and learning support",
    solves:
      "Improves learning in schools that already exist. Reusable textbooks can go straight to the classrooms that need them.",
  },
};

export interface RankedRegion {
  rank: number;
  country: string;
  iso: string;
  PRI: number;
  driver: string;
  oos_total_year: number | null;
  transition_loss?: number | null;
  transition_loss_year?: number | null;
  lays_year: number | null;
}

export interface Recommendation {
  iso: string;
  country: string;
  rank: number;
  score: number;
  response: ResponseKey;
  label: string;
  solves: string;
  reason: string;
}

export function responseForDriver(driver: string): ResponseKey {
  if (driver.includes("transition")) return "transition_support";
  if (driver.includes("learning")) return "teacher_support";
  return "expand_access";
}

export function recommend(rows: RankedRegion[], topN = 5): Recommendation[] {
  return rows.slice(0, topN).map((r) => {
    const response = responseForDriver(r.driver);
    const score = Number(r.PRI.toFixed(1));
    const years =
      `Out-of-school data from ${r.oos_total_year ?? "an unknown year"}; ` +
      `transition data from ${r.transition_loss_year ?? "an unknown year"}; ` +
      `learning data from ${r.lays_year ?? "an unknown year"}.`;
    return {
      iso: r.iso,
      country: r.country,
      rank: r.rank,
      score,
      response,
      label: RESPONSES[response].label,
      solves: RESPONSES[response].solves,
      reason: `Ranked ${r.rank} of ${rows.length} with a score of ${score}. The main driver is ${r.driver}. ${years}`,
    };
  });
}

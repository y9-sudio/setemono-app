/** 波及ルールの日本の指標から、アメリカの同じ指標を探す（名前の違うものだけ書く）。 */
const US_COUNTERPART: Readonly<Record<string, string>> = {
  "jp.university_enrollment_rate": "us.college_enrollment_rate",
};

export function usCounterpart(japanIndicator: string): string {
  return US_COUNTERPART[japanIndicator] ?? `us.${japanIndicator.slice("jp.".length)}`;
}

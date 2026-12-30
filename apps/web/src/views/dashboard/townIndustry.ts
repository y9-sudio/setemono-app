import { concernsRegion } from "@toki/engine";
import type { EventCard, IndicatorSeries } from "@toki/schema";

/** 「街の産業のうつりかわり」に並べるもの（P22）。その年までのものだけを、古い順に選ぶ。 */

export interface WorkerPoint {
  readonly year: number;
  readonly value: number;
}

/** 工場などの製造業で働く人の、実績の点。 */
export function workerPoints(
  series: IndicatorSeries | undefined,
  year: number,
): readonly WorkerPoint[] {
  return (series?.points ?? [])
    .filter((point) => point.kind === "fact" && point.year <= year)
    .map((point) => ({ year: point.year, value: point.value }))
    .toSorted((a, b) => a.year - b.year);
}

/** 産業の出来事のカードを、街とその都道府県のもの（local）と、全国のもの（national）に分ける。 */
export function townIndustryCards(
  cards: readonly EventCard[],
  homePlace: string,
  year: number,
): { readonly local: readonly EventCard[]; readonly national: readonly EventCard[] } {
  const shown = cards
    .filter(
      (card) =>
        card.topics?.includes("industry") === true &&
        Number(card.date.slice(0, 4)) <= year &&
        concernsRegion(card.place, homePlace),
    )
    .toSorted((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  return {
    local: shown.filter((card) => card.place.includes("-")),
    national: shown.filter((card) => !card.place.includes("-")),
  };
}

/** 線でつなぐ区間に分ける。値のない年が2年以上続くところは、つながない。 */
export function workerRuns(points: readonly WorkerPoint[]): readonly (readonly WorkerPoint[])[] {
  const runs: WorkerPoint[][] = [];
  for (const point of points) {
    const run = runs.at(-1);
    const last = run?.at(-1);
    if (run === undefined || last === undefined || point.year - last.year > 2) runs.push([point]);
    else run.push(point);
  }
  return runs;
}

/** 横の位置（小さい順）が近い番号を、重ならないように2段に分ける。0が上の段、1が下の段。 */
export function markRows(xs: readonly number[], width: number): readonly (0 | 1)[] {
  const lastX = [Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY];
  return xs.map((x) => {
    const row = x - (lastX[0] ?? 0) >= width || (lastX[1] ?? 0) > (lastX[0] ?? 0) ? 0 : 1;
    lastX[row] = x;
    return row;
  });
}

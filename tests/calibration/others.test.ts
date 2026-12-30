/**
 * 中国・韓国・ドイツの史実再現テスト（P19、CLAUDE.md ルール4）。
 *
 * 日本・アメリカのテスト（macro.test.ts）と同じ計算のアメリカを受け取って、始まりの年（中国は1987年、
 * 韓国・ドイツは1960年）のデータから2025年まで通しで計算し、tolerances.json の otherCountries の
 * 2段の基準（毎年の誤差の上限と、全期間の RMSE の上限）で比べる。データのない年は比べない。
 */
import {
  DEFAULT_INITIAL_ASSUMPTIONS,
  DEFAULT_MACRO_PARAMS,
  HISTORICAL_MACRO_SHOCKS,
  indexIndicators,
  leaderFromRun,
  macroStateFromData,
  OTHER_COUNTRIES,
  OTHER_COUNTRY_SETTINGS,
  OTHER_HISTORICAL_SHOCKS,
  runMacro,
  runOtherCountryHistory,
  type OtherCountry,
} from "@toki/engine";
import { describe, expect, it } from "vitest";
import { loadCountryIndicators, loadEventCards } from "../support/load-data";
import { loadTolerances } from "./tolerances";

const { period, otherCountries } = loadTolerances();
const table = indexIndicators(loadCountryIndicators());
const start = macroStateFromData(table, period.from - 1, DEFAULT_INITIAL_ASSUMPTIONS);
const leaders = leaderFromRun(
  start,
  runMacro(start, period.to, DEFAULT_MACRO_PARAMS, table, { shocks: HISTORICAL_MACRO_SHOCKS }),
);
const runs = Object.fromEntries(
  OTHER_COUNTRIES.map((country) => [
    country,
    runOtherCountryHistory(table, country, leaders, period.to),
  ]),
) as Record<OtherCountry, ReturnType<typeof runOtherCountryHistory>>;

const COMPARED = [
  ["real_growth", "realGrowth", "real_gdp", "log_change"],
  ["inflation", "inflation", "cpi", "log_change"],
  ["unemployment", "unemployment", "unemployment_rate", "level"],
] as const;
const CASES = OTHER_COUNTRIES.flatMap((country) =>
  COMPARED.map(([name, output, series, transform]) => {
    const prefix = country.toLowerCase();
    const values = table.get(`${prefix}.${series}`);
    const years = runs[country].flatMap(({ year, outputs }) => {
      const now = values?.get(year);
      const before = values?.get(year - 1);
      const model = outputs[output];
      if (now === undefined || model === undefined) return [];
      if (transform === "level") return [{ year, actual: now, error: model - now }];
      if (before === undefined) return [];
      const actual = 100 * Math.log(now / before);
      return [{ year, actual, error: model - actual }];
    });
    return { id: `${prefix}.${name}`, years };
  }),
);
const rms = (values: readonly number[]) =>
  Math.sqrt(values.reduce((sum, v) => sum + v * v, 0) / values.length);

describe("史実再現テスト（中国・韓国・ドイツ）", () => {
  it("tolerances.json に、比べる指標がすべて定義されている", () => {
    expect(Object.keys(otherCountries.indicators).sort()).toStrictEqual(
      CASES.map(({ id }) => id).sort(),
    );
  });

  it.each(CASES.map((c) => [c.id, c] as const))("%s が2段の基準に収まる", (id, { years }) => {
    const tolerance = otherCountries.indicators[id];
    if (tolerance === undefined) throw new Error(`${id} の許容誤差がありません`);
    expect(years.length).toBeGreaterThan(30);
    const outside = years.filter(({ error }) => Math.abs(error) > tolerance.maxAbsError);
    expect(outside).toStrictEqual([]);
    expect(rms(years.map(({ error }) => error))).toBeLessThanOrEqual(tolerance.maxRmse);
  });

  it.each(CASES.map((c) => [c.id, c] as const))(
    "%s の RMSE の上限は、実績の標準偏差より小さい（平均をずっと出す計算と区別できる）",
    (id, { years }) => {
      const mean = years.reduce((sum, { actual }) => sum + actual, 0) / years.length;
      const deviation = rms(years.map(({ actual }) => actual - mean));
      expect(otherCountries.indicators[id]?.maxRmse).toBeLessThan(deviation);
    },
  );

  it("変化の速さの上限（ルール5）に当たった年がない", () => {
    for (const country of OTHER_COUNTRIES) {
      expect(runs[country].filter(({ outputs }) => outputs.limited.length > 0)).toStrictEqual([]);
    }
  });
});

describe("出来事によるずれ（中国・韓国・ドイツ）", () => {
  const cards = new Map(loadEventCards().map((card) => [card.id, card]));

  it.each(OTHER_HISTORICAL_SHOCKS.map((s) => [`${s.eventCardId}・${s.target}`, s] as const))(
    "%s は出典つきの事実カードにひも付いている（ルール1）",
    (_name, shock) => {
      const card = cards.get(shock.eventCardId);
      expect(card).toMatchObject({ kind: "fact", status: "ok" });
      expect(card?.sources.length).toBeGreaterThan(0);
      expect(["WORLD", shock.country]).toContain(card?.place);
      // カードの年かその翌年から。ドイツの労働市場改革だけは、2003〜06年に段階的に行われたので2006年から
      const wait = shock.eventCardId === "de-2003-labour-market-reform" ? 3 : 1;
      const delay = shock.year - Number(card?.date.slice(0, 4));
      expect(delay).toBeGreaterThanOrEqual(0);
      expect(delay).toBeLessThanOrEqual(wait);
      expect(shock.untilYear ?? shock.year).toBeGreaterThanOrEqual(shock.year);
      expect(shock.year).toBeGreaterThan(OTHER_COUNTRY_SETTINGS[shock.country].startYear);
    },
  );
});

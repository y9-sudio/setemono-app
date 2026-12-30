/**
 * 史実再現テスト（CLAUDE.md ルール4、macro/DESIGN.md「承認済みの決定」）。
 *
 * 主人公が何もしないベースラインで、1960年のデータから始めて2025年までマクロモデルを通しで計算し、
 * 日米の実質成長率・物価上昇率・失業率・長期金利を tests/calibration/tolerances.json の2段の基準で比べる
 * （2026-12-05 承認）。1段目：毎年の誤差が上限に収まる。2段目：全期間の RMSE が上限に収まる。
 * データのない年は比べない。中国・韓国・ドイツの出来事が輸出を通して届く分（P20）も入れて計算する。
 */
import {
  DEFAULT_INITIAL_ASSUMPTIONS,
  DEFAULT_MACRO_PARAMS,
  HISTORICAL_MACRO_SHOCKS,
  indexIndicators,
  macroStateFromData,
  overseasDemandHistory,
  runMacro,
  totalOverseasDemand,
} from "@toki/engine";
import { describe, expect, it } from "vitest";
import { loadCountryIndicators, loadEventCards } from "../support/load-data";
import { COMPARED, compareIndicator, describeFailures, type ComparedId } from "./compare";
import { loadTolerances } from "./tolerances";

const tolerances = loadTolerances();
const table = indexIndicators(loadCountryIndicators());
const START_YEAR = tolerances.period.from - 1;
const start = macroStateFromData(table, START_YEAR, DEFAULT_INITIAL_ASSUMPTIONS);
const runWith = (overseasDemand: (year: number) => number) =>
  runMacro(start, tolerances.period.to, DEFAULT_MACRO_PARAMS, table, {
    shocks: HISTORICAL_MACRO_SHOCKS,
    overseasDemand,
  });
const without = runWith(() => 0);
const demand = overseasDemandHistory(table, start, without);
const run = runWith((year) => totalOverseasDemand(demand, year));

describe("史実再現テスト（1960年から2025年まで通しで計算）", () => {
  it("tolerances.json に、比べる指標がすべて定義されている", () => {
    expect(Object.keys(tolerances.indicators).sort()).toStrictEqual(Object.keys(COMPARED).sort());
  });

  it("計算した年が比べる期間と一致する", () => {
    expect(run[0]?.year).toBe(tolerances.period.from);
    expect(run.at(-1)?.year).toBe(tolerances.period.to);
  });

  it.each(Object.keys(COMPARED) as ComparedId[])("%s の毎年の値が許容誤差に収まる", (id) => {
    const tolerance = tolerances.indicators[id];
    if (tolerance === undefined) throw new Error(`${id} の許容誤差がありません`);
    const comparison = compareIndicator(table, run, id, tolerance);
    expect(comparison.years.length, `${id}：比べた年がありません`).toBeGreaterThan(0);
    const failures = comparison.years.filter((entry) => !entry.withinTolerance);
    expect(failures, describeFailures(comparison, tolerance)).toStrictEqual([]);
  });

  it.each(Object.keys(COMPARED) as ComparedId[])(
    "%s の全期間の RMSE が上限に収まる（2段目の基準）",
    (id) => {
      const tolerance = tolerances.indicators[id];
      if (tolerance === undefined) throw new Error(`${id} の許容誤差がありません`);
      const comparison = compareIndicator(table, run, id, tolerance);
      expect(
        comparison.rmse,
        `${id}：RMSE ${comparison.rmse.toFixed(2)}（上限 ${tolerance.maxRmse.toFixed(2)}）`,
      ).toBeLessThanOrEqual(tolerance.maxRmse);
    },
  );

  it("除いた年には、データのある年だけを書いている（理由のない除外をしない）", () => {
    for (const [id, tolerance] of Object.entries(tolerances.indicators)) {
      for (const { year } of tolerance.excludedYears) {
        expect(year, id).toBeGreaterThanOrEqual(tolerances.period.from);
        expect(year, id).toBeLessThanOrEqual(tolerances.period.to);
      }
    }
  });

  it("海外から届く分（P20）は、輸出の統計のある1979年からで、日本だけを動かす", () => {
    expect(Math.min(...demand.keys())).toBe(1979);
    expect(totalOverseasDemand(demand, 1998)).toBeLessThan(0); // 韓国の通貨危機
    for (const [index, { year, outputs }] of run.entries()) {
      expect(outputs.US).toStrictEqual(without[index]?.outputs.US);
      if (year < 1979) expect(outputs.JP).toStrictEqual(without[index]?.outputs.JP);
    }
  });

  it("変化の速さの上限（ルール5）に当たった年がない", () => {
    const hits = run.flatMap(({ year, outputs }) =>
      (["JP", "US"] as const).flatMap((country) =>
        outputs[country].limited.map((item) => `${String(year)} ${country} ${item}`),
      ),
    );
    expect(hits).toStrictEqual([]);
  });
});

describe("出来事による一時的なずれ（DESIGN.md 案の2）", () => {
  const cards = new Map(loadEventCards().map((card) => [card.id, card]));

  it.each(HISTORICAL_MACRO_SHOCKS.map((shock) => [shock.eventCardId, shock] as const))(
    "%s は出典つきの事実カードにひも付いている（ルール1）",
    (_id, shock) => {
      const card = cards.get(shock.eventCardId);
      expect(card, shock.eventCardId).toBeDefined();
      expect(card?.kind).toBe("fact");
      expect(card?.status).toBe("ok");
      expect(card?.sources.length).toBeGreaterThan(0);
      // カードの年と、ずれを入れる年が合っている（カードの年かその翌年まで）
      const cardYear = Number(card?.date.slice(0, 4));
      expect(shock.year - cardYear).toBeGreaterThanOrEqual(0);
      expect(shock.year - cardYear).toBeLessThanOrEqual(1);
    },
  );
});

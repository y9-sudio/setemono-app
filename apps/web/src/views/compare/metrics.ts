import type { YearRecord } from "@toki/engine";
import type { DataKind, IndicatorSeries } from "@toki/schema";

/** A・B の線の色（検証済みの配色の1・2番目：青・橙。白い背景で色覚の違いがあっても見分けられる）。 */
export const SERIES_COLORS = { a: "#257de0", b: "#f47230" } as const;

/** 分岐の比較で並べる値（P7）。 */
export interface CompareMetric {
  readonly id: string;
  readonly title: string;
  readonly unit: string;
  readonly value: (record: YearRecord) => MetricPoint | undefined;
}

export interface MetricPoint {
  readonly value: number;
  /** 指標の種類（史実・推計・シナリオ・改変）。主人公の値（ゲームの計算）は undefined */
  readonly kind?: DataKind;
}

const COUNTRY_IDS = [
  "jp.real_gdp",
  "jp.cpi",
  "jp.unemployment_rate",
  "jp.basic_discount_rate",
  "jp.nominal_wage_index",
  "jp.usd_jpy",
] as const;

/** 主人公 → 街 → 日本の順。指標の名前と単位はデータの値を使う。 */
export function compareMetrics(meta: ReadonlyMap<string, IndicatorSeries>): CompareMetric[] {
  const indicator = (id: string): CompareMetric => ({
    id,
    title: meta.get(id)?.title ?? id,
    unit: meta.get(id)?.unit ?? "",
    value: (record) => {
      const point = record.state.countries.JP.indicators[id];
      return point === undefined ? undefined : { value: point.value, kind: point.kind };
    },
  });
  return [
    {
      id: "protagonist.savings",
      title: "主人公の貯金",
      unit: "円",
      value: (record) =>
        record.state.protagonist.age === null
          ? undefined
          : { value: record.state.protagonist.savings },
    },
    {
      id: "protagonist.gross",
      title: "主人公の年収（額面）",
      unit: "円",
      value: (record) => {
        const gross = record.state.protagonist.money?.gross;
        return gross?.status === "ok" ? { value: gross.amount } : undefined;
      },
    },
    {
      id: "region.population",
      title: "暮らす街の人口",
      unit: "人",
      // 街の違うセーブどうしでも比べられるように、それぞれの記録の街の値を使う
      value: ({ state: { region } }) => {
        const point = region.indicators[`${region.place.toLowerCase()}.population`];
        return point === undefined ? undefined : { value: point.value, kind: point.kind };
      },
    },
    {
      id: "region.deviation",
      title: "街の史実からのずれ度",
      unit: "点",
      value: (record) => ({ value: record.state.region.deviation }),
    },
    ...COUNTRY_IDS.map((id) => indicator(id)),
  ];
}

/** 年ごとの値（値のない年は入れない）。 */
export function metricSeries(
  records: readonly YearRecord[],
  metric: CompareMetric,
): { readonly year: number; readonly point: MetricPoint }[] {
  return records.flatMap((record) => {
    const point = metric.value(record);
    return point === undefined || !Number.isFinite(point.value)
      ? []
      : [{ year: record.year, point }];
  });
}

/** 表に出す年：5年ごとと、分かれた年。 */
export function tableYears(
  startYear: number,
  endYear: number,
  divergence: number | null,
): number[] {
  const years = new Set<number>();
  for (let year = Math.ceil(startYear / 5) * 5; year <= endYear; year += 5) years.add(year);
  if (divergence !== null) years.add(divergence);
  return [...years].sort((a, b) => a - b);
}

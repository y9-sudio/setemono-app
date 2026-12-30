import type { WorldData } from "@toki/engine";
import {
  BranchPointListSchema,
  CrossSectionTableSchema,
  EventCardSchema,
  IndicatorSeriesSchema,
  InfluenceLimitsSchema,
  InstitutionRuleTableSchema,
  LeadLagListSchema,
  MortalityTableSchema,
  PlaceSeriesTableSchema,
  ProjectionSeriesSchema,
  ScenarioDefinitionSchema,
  SourceRegistrySchema,
  SpilloverRuleSchema,
  type IndicatorSeries,
  type InfluenceLimits,
  type LeadLag,
  type PlaceSeriesTable,
  type ProjectionSeries,
  type SourceRecord,
} from "@toki/schema";
import { HOME_PLACES } from "../game/homePlaces";

/**
 * リポジトリの data/ を読み込んでエンジンに渡す形にする（ビルド時に取り込む）。
 * 読み込むときにスキーマで検証し、形の違うデータでゲームを動かさない。
 *
 * 世界・国・制度・出来事カードは起動時の本体に入れる。市区町ごとの指標・将来推計・影響の上限と、市区町村の地価の表は
 * 大きいので別のファイルに分け、選んだ舞台の分だけを読み込む（P16）。
 */

const indicatorFiles = import.meta.glob<unknown>(
  ["../../../../data/world/indicators/*.json", "../../../../data/countries/**/indicators/*.json"],
  {
    eager: true,
    import: "default",
  },
);
const eventFiles = import.meta.glob<unknown>("../../../../data/**/events/*.json", {
  eager: true,
  import: "default",
});
const ruleFiles = import.meta.glob<unknown>("../../../../data/**/rules/*.json", {
  eager: true,
  import: "default",
});
const tableFiles = import.meta.glob<unknown>("../../../../data/**/tables/*.json", {
  eager: true,
  import: "default",
});
const placeTableFiles = import.meta.glob<unknown>("../../../../data/**/place_tables/*.json", {
  import: "default",
});
const projectionFiles = import.meta.glob<unknown>(
  "../../../../data/countries/**/projections/*.json",
  {
    eager: true,
    import: "default",
  },
);
/** 市区町ごとのデータ。1つの市区町の分は、1つのファイルにまとめて配る（vite.config.ts）。 */
const regionFiles = import.meta.glob<unknown>(
  [
    "../../../../data/regions/*/indicators/*.json",
    "../../../../data/regions/*/projections/*.json",
    "../../../../data/regions/*/influence_limits.json",
  ],
  { import: "default" },
);
const scenarioFiles = import.meta.glob<unknown>(
  ["../../../../data/scenarios/*.json", "!../../../../data/scenarios/branch_points.json"],
  { eager: true, import: "default" },
);
const branchPointFile = import.meta.glob<unknown>("../../../../data/scenarios/branch_points.json", {
  eager: true,
  import: "default",
});
const spilloverFiles = import.meta.glob<unknown>("../../../../data/spillover/*.json", {
  eager: true,
  import: "default",
});
const leadLagFile = import.meta.glob<unknown>("../../../../data/comparisons/lead_lag.json", {
  eager: true,
  import: "default",
});
const mortalityFiles = import.meta.glob<unknown>("../../../../data/countries/*/mortality.json", {
  eager: true,
  import: "default",
});
const sourcesFile = import.meta.glob<unknown>("../../../../data/sources.json", {
  eager: true,
  import: "default",
});

/** ファイル名の順に並べる（読み込み順で結果が変わらないように）。 */
function sortedValues(files: Record<string, unknown>): unknown[] {
  return Object.keys(files)
    .sort()
    .map((key) => files[key]);
}

/** データの版（セーブデータと照合する）。データを作り直したら上げる（セーブの再計算の結果が変わりうるため）。 */
export const DATA_VERSION = "repo-data-1920-2100";

interface RegionData {
  readonly indicators: readonly IndicatorSeries[];
  readonly projections: readonly ProjectionSeries[];
  readonly influenceLimits: readonly InfluenceLimits[];
}

/** 読み込みの途中と結果を覚えておき、同じものを2度読まない。失敗したら忘れて、次に読み直せるようにする。 */
function remember<T>(cache: Map<string, Promise<T>>, key: string, load: () => Promise<T>) {
  const known = cache.get(key);
  if (known !== undefined) return known;
  const promise = load().catch((error: unknown) => {
    cache.delete(key);
    throw error;
  });
  cache.set(key, promise);
  return promise;
}

async function readAll(
  files: Record<string, () => Promise<unknown>>,
  matches: (key: string) => boolean,
): Promise<unknown[]> {
  const chosen = Object.entries(files)
    .filter(([key]) => matches(key))
    .sort(([a], [b]) => (a < b ? -1 : 1));
  return Promise.all(chosen.map(([, load]) => load()));
}

const regionCache = new Map<string, Promise<RegionData>>();
function loadRegion(place: string): Promise<RegionData> {
  return remember(regionCache, place, async () => {
    const dir = HOME_PLACES.find(({ id }) => id === place)?.dir;
    if (dir === undefined) return { indicators: [], projections: [], influenceLimits: [] };
    const read = (rest: string) =>
      readAll(regionFiles, (key) => key.includes(`/data/regions/${dir}/${rest}`));
    const [indicators, projections, limits] = await Promise.all([
      read("indicators/"),
      read("projections/"),
      read("influence_limits.json"),
    ]);
    return {
      indicators: indicators.map((file) => IndicatorSeriesSchema.parse(file)),
      projections: projections.map((file) => ProjectionSeriesSchema.parse(file)),
      influenceLimits: limits.map((file) => InfluenceLimitsSchema.parse(file)),
    };
  });
}

const placeTableCache = new Map<string, Promise<PlaceSeriesTable[]>>();
function loadPlaceTables(): Promise<PlaceSeriesTable[]> {
  return remember(placeTableCache, "all", async () =>
    (await readAll(placeTableFiles, () => true)).map((file) => PlaceSeriesTableSchema.parse(file)),
  );
}

/** 国などの共通のデータ。スキーマの検証に時間がかかるので、1度だけ作る。 */
let commonData: Omit<WorldData, "placeTables" | "influenceLimits"> | null = null;

/** 舞台の市区町（1つ以上）で遊ぶのに要るデータ。指標などは、その市区町と国の分だけが入る。 */
export async function loadWorldData(homePlaces: readonly string[]): Promise<WorldData> {
  const places = [...new Set(homePlaces)].sort();
  const [placeTables, ...regions] = await Promise.all([
    loadPlaceTables(),
    ...places.map((place) => loadRegion(place)),
  ]);
  commonData ??= loadCommonData();
  return {
    ...commonData,
    indicators: [
      ...(commonData.indicators ?? []),
      ...regions.flatMap(({ indicators }) => indicators),
    ],
    projections: [
      ...(commonData.projections ?? []),
      ...regions.flatMap(({ projections }) => projections),
    ],
    influenceLimits: regions.flatMap(({ influenceLimits }) => influenceLimits),
    placeTables,
  };
}

function loadCommonData(): Omit<WorldData, "placeTables" | "influenceLimits"> {
  return {
    version: DATA_VERSION,
    indicators: sortedValues(indicatorFiles).map((file) => IndicatorSeriesSchema.parse(file)),
    eventCards: sortedValues(eventFiles).map((file) => EventCardSchema.parse(file)),
    rules: sortedValues(ruleFiles).map((file) => InstitutionRuleTableSchema.parse(file)),
    tables: sortedValues(tableFiles).map((file) => CrossSectionTableSchema.parse(file)),
    projections: sortedValues(projectionFiles).map((file) => ProjectionSeriesSchema.parse(file)),
    scenarios: sortedValues(scenarioFiles).map((file) => ScenarioDefinitionSchema.parse(file)),
    branchPoints: sortedValues(branchPointFile).flatMap(
      (file) => BranchPointListSchema.parse(file).branchPoints,
    ),
    spilloverRules: sortedValues(spilloverFiles).map((file) => SpilloverRuleSchema.parse(file)),
    mortality: sortedValues(mortalityFiles).map((file) => MortalityTableSchema.parse(file)),
  };
}

/** 出典台帳（data/sources.json）。クレジットの表示に使う（ルール7）。 */
export function loadSources(): SourceRecord[] {
  const [file] = sortedValues(sourcesFile);
  return SourceRegistrySchema.parse(file).sources;
}

/** 日本と中国・韓国・ドイツの先行・遅れ（P19）。画面で比べるためだけのデータで、計算には使わない。 */
export function loadLeadLags(): readonly LeadLag[] {
  return sortedValues(leadLagFile).flatMap((raw) => LeadLagListSchema.parse(raw).items);
}

import type { WorldData } from "@toki/engine";
import {
  BranchPointListSchema,
  CrossSectionTableSchema,
  EventCardSchema,
  IndicatorSeriesSchema,
  InfluenceLimitsSchema,
  InstitutionRuleTableSchema,
  MortalityTableSchema,
  PlaceSeriesTableSchema,
  ProjectionSeriesSchema,
  ScenarioDefinitionSchema,
  SourceRegistrySchema,
  SpilloverRuleSchema,
  type SourceRecord,
} from "@toki/schema";

/**
 * リポジトリの data/ を読み込んでエンジンに渡す形にする（ビルド時に取り込む）。
 * 読み込むときにスキーマで検証し、形の違うデータでゲームを動かさない。
 */

const indicatorFiles = import.meta.glob<unknown>("../../../../data/**/indicators/*.json", {
  eager: true,
  import: "default",
});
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
// 市区町村の地価（約1.9MB）を含む。いまは起動時に読み込む（読み込みを遅らせるのは P6 の画面づくりで考える）
const placeTableFiles = import.meta.glob<unknown>("../../../../data/**/place_tables/*.json", {
  eager: true,
  import: "default",
});
const projectionFiles = import.meta.glob<unknown>("../../../../data/**/projections/*.json", {
  eager: true,
  import: "default",
});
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
const influenceFiles = import.meta.glob<unknown>("../../../../data/**/influence_limits.json", {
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

export function loadWorldData(): WorldData {
  return {
    version: DATA_VERSION,
    indicators: sortedValues(indicatorFiles).map((file) => IndicatorSeriesSchema.parse(file)),
    eventCards: sortedValues(eventFiles).map((file) => EventCardSchema.parse(file)),
    rules: sortedValues(ruleFiles).map((file) => InstitutionRuleTableSchema.parse(file)),
    tables: sortedValues(tableFiles).map((file) => CrossSectionTableSchema.parse(file)),
    placeTables: sortedValues(placeTableFiles).map((file) => PlaceSeriesTableSchema.parse(file)),
    projections: sortedValues(projectionFiles).map((file) => ProjectionSeriesSchema.parse(file)),
    scenarios: sortedValues(scenarioFiles).map((file) => ScenarioDefinitionSchema.parse(file)),
    branchPoints: sortedValues(branchPointFile).flatMap(
      (file) => BranchPointListSchema.parse(file).branchPoints,
    ),
    spilloverRules: sortedValues(spilloverFiles).map((file) => SpilloverRuleSchema.parse(file)),
    influenceLimits: sortedValues(influenceFiles).map((file) => InfluenceLimitsSchema.parse(file)),
    mortality: sortedValues(mortalityFiles).map((file) => MortalityTableSchema.parse(file)),
  };
}

/** 出典台帳（data/sources.json）。クレジットの表示に使う（ルール7）。 */
export function loadSources(): SourceRecord[] {
  const [file] = sortedValues(sourcesFile);
  return SourceRegistrySchema.parse(file).sources;
}

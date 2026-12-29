/** テスト用：data/ の実データ（指標の時系列）を読み込む。 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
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
  SpilloverRuleSchema,
  type BranchPoint,
  type CrossSectionTable,
  type EventCard,
  type IndicatorSeries,
  type InfluenceLimits,
  type InstitutionRuleTable,
  type MortalityTable,
  type PlaceSeriesTable,
  type ProjectionSeries,
  type ScenarioDefinition,
  type SpilloverRule,
} from "@toki/schema";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const DATA = path.join(ROOT, "data");

function jsonFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => path.join(dir, name));
}

/**
 * 地域・市町村の指標と事実カードの置き場所（場所コードの小文字 → data/regions/ の下のフォルダ）。
 * scripts/toki_data/common.py の REGION_DIRS と同じにする。
 */
export const REGION_DIRS: Readonly<Record<string, string>> = {
  "jp-01": "jp-hokkaido",
  "jp-01100": "jp-hokkaido-sapporo",
  "jp-01202": "jp-hokkaido-hakodate",
  "jp-01204": "jp-hokkaido-asahikawa",
  "jp-04": "jp-miyagi",
  "jp-04100": "jp-miyagi-sendai",
  "jp-08": "jp-ibaraki",
  "jp-08201": "jp-ibaraki-mito",
  "jp-09": "jp-tochigi",
  "jp-09201": "jp-tochigi-utsunomiya",
  "jp-10": "jp-gunma",
  "jp-10201": "jp-gunma-maebashi",
  "jp-11": "jp-saitama",
  "jp-11100": "jp-saitama-saitama",
  "jp-12": "jp-chiba",
  "jp-12100": "jp-chiba-chiba",
  "jp-13": "jp-tokyo",
  "jp-13104": "jp-tokyo-shinjuku",
  "jp-13108": "jp-tokyo-koto",
  "jp-13112": "jp-tokyo-setagaya",
  "jp-14": "jp-kanagawa",
  "jp-14100": "jp-kanagawa-yokohama",
  "jp-14130": "jp-kanagawa-kawasaki",
  "jp-14150": "jp-kanagawa-sagamihara",
  "jp-15": "jp-niigata",
  "jp-15100": "jp-niigata-niigata",
  "jp-22": "jp-shizuoka",
  "jp-22100": "jp-shizuoka-shizuoka",
  "jp-22130": "jp-shizuoka-hamamatsu",
  "jp-23": "jp-aichi",
  "jp-23100": "jp-aichi-nagoya",
  "jp-25": "jp-shiga",
  "jp-25201": "jp-shiga-otsu",
  "jp-26": "jp-kyoto",
  "jp-26100": "jp-kyoto-kyoto",
  "jp-26204": "jp-kyoto-uji",
  "jp-26206": "jp-kyoto-kameoka",
  "jp-26207": "jp-kyoto-joyo",
  "jp-26208": "jp-kyoto-muko",
  "jp-26209": "jp-kyoto-nagaokakyo",
  "jp-26210": "jp-kyoto-yawata",
  "jp-26211": "jp-kyoto-kyotanabe",
  "jp-27": "jp-osaka",
  "jp-27100": "jp-osaka-osaka",
  "jp-27140": "jp-osaka-sakai",
  "jp-27203": "jp-hokusetsu-toyonaka",
  "jp-27204": "jp-hokusetsu-ikeda",
  "jp-27205": "jp-hokusetsu-suita",
  "jp-27207": "jp-hokusetsu-takatsuki",
  "jp-27211": "jp-hokusetsu-ibaraki",
  "jp-27220": "jp-hokusetsu-minoh",
  "jp-27224": "jp-hokusetsu-settsu",
  "jp-27301": "jp-hokusetsu-shimamoto",
  "jp-27321": "jp-hokusetsu-toyono",
  "jp-27322": "jp-hokusetsu-nose",
  "jp-28": "jp-hanshin",
  "jp-28100": "jp-hyogo-kobe",
  "jp-28202": "jp-hanshin-amagasaki",
  "jp-28204": "jp-hanshin-nishinomiya",
  "jp-28206": "jp-hanshin-ashiya",
  "jp-28207": "jp-hanshin-itami",
  "jp-28214": "jp-hanshin",
  "jp-28217": "jp-hanshin-kawanishi",
  "jp-28219": "jp-hanshin-sanda",
  "jp-28301": "jp-hanshin-inagawa",
  "jp-29": "jp-nara",
  "jp-29201": "jp-nara-nara",
  "jp-30": "jp-wakayama",
  "jp-30201": "jp-wakayama-wakayama",
  "jp-33": "jp-okayama",
  "jp-33100": "jp-okayama-okayama",
  "jp-34": "jp-hiroshima",
  "jp-34100": "jp-hiroshima-hiroshima",
  "jp-40": "jp-fukuoka",
  "jp-40100": "jp-fukuoka-kitakyushu",
  "jp-40130": "jp-fukuoka-fukuoka",
  "jp-40203": "jp-fukuoka-kurume",
  "jp-43": "jp-kumamoto",
  "jp-43100": "jp-kumamoto-kumamoto",
  "jp-43216": "jp-kumamoto-koshi",
  "jp-43403": "jp-kumamoto-ozu",
  "jp-43404": "jp-kumamoto-kikuyo",
  "jp-47": "jp-okinawa",
  "jp-47201": "jp-okinawa-naha",
  "jp-47211": "jp-okinawa-okinawa",
};

type DataKind =
  "indicators" | "events" | "rules" | "tables" | "place_tables" | "geo" | "projections";

/** data/countries/<国>/<kind>/ と data/regions/<地域>/<kind>/ の JSON のパス。 */
function nestedJsonFiles(kind: DataKind): string[] {
  return ["countries", "regions"].flatMap((group) => {
    const dir = path.join(DATA, group);
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .flatMap((entry) => jsonFiles(path.join(dir, entry.name, kind)));
  });
}

/**
 * 指標の時系列のファイルのパスを、決まった順で返す。
 * data/world/indicators/、data/countries/<国>/indicators/、data/regions/<地域>/indicators/。
 */
export function indicatorFiles(): string[] {
  return [
    ...jsonFiles(path.join(DATA, "world", "indicators")),
    ...nestedJsonFiles("indicators"),
  ].sort();
}

/** 指標IDの場所の部分（"jp"、"world"、"jp-28214"）から、その指標を置くフォルダ（data/ からの相対）を返す。 */
export function expectedIndicatorDir(id: string): string {
  const prefix = id.split(".", 1)[0] ?? "";
  if (prefix === "world") return path.join("world", "indicators");
  if (prefix.includes("-")) {
    const region = REGION_DIRS[prefix];
    if (region === undefined)
      throw new Error(`地域 ${prefix} の置き場所が REGION_DIRS にありません`);
    return path.join("regions", region, "indicators");
  }
  return path.join("countries", prefix, "indicators");
}

/** すべての指標（世界・国・地域）を読み、スキーマで検証して返す。 */
export function loadIndicators(): IndicatorSeries[] {
  return indicatorFiles().map((file) =>
    IndicatorSeriesSchema.parse(JSON.parse(readFileSync(file, "utf-8")) as unknown),
  );
}

/** 世界・国レベルの指標だけを返す（地域・市町村の指標を除く）。 */
export function loadCountryIndicators(): IndicatorSeries[] {
  return loadIndicators().filter((series) => !series.place.includes("-"));
}

/** 地域・市町村の指標だけを返す。 */
export function loadRegionIndicators(): IndicatorSeries[] {
  return loadIndicators().filter((series) => series.place.includes("-"));
}

/** data/spillover/*.json（波及ルール）のパスを、決まった順で返す。 */
export function spilloverFiles(): string[] {
  const dir = path.join(DATA, "spillover");
  return readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => path.join(dir, name))
    .sort();
}

/**
 * 事実カードのファイルのパスを、決まった順で返す。
 * data/world/events/、data/countries/<国>/events/、data/regions/<地域>/events/。
 */
export function eventCardFiles(): string[] {
  return [...jsonFiles(path.join(DATA, "world", "events")), ...nestedJsonFiles("events")].sort();
}

/** 事実カードをすべて読み、スキーマで検証して返す。 */
export function loadEventCards(): EventCard[] {
  return eventCardFiles().map((file) =>
    EventCardSchema.parse(JSON.parse(readFileSync(file, "utf-8")) as unknown),
  );
}

/** 年度別の制度（data/countries/<国>/rules/、data/regions/<地域>/rules/）のパスを、決まった順で返す。 */
export function ruleFiles(): string[] {
  return nestedJsonFiles("rules").sort();
}

/** 年度別の制度をすべて読み、スキーマで検証して返す。 */
export function loadRules(): InstitutionRuleTable[] {
  return ruleFiles().map((file) =>
    InstitutionRuleTableSchema.parse(JSON.parse(readFileSync(file, "utf-8")) as unknown),
  );
}

/** 断面の表（data/countries/<国>/tables/、data/regions/<地域>/tables/）のパスを、決まった順で返す。 */
export function tableFiles(): string[] {
  return nestedJsonFiles("tables").sort();
}

/** 断面の表をすべて読み、スキーマで検証して返す。 */
export function loadTables(): CrossSectionTable[] {
  return tableFiles().map((file) =>
    CrossSectionTableSchema.parse(JSON.parse(readFileSync(file, "utf-8")) as unknown),
  );
}

/** 場所ごとの時系列の表（data/countries/<国>/place_tables/）のパスを、決まった順で返す（P5）。 */
export function placeTableFiles(): string[] {
  return nestedJsonFiles("place_tables").sort();
}

/** 場所ごとの時系列の表をすべて読み、スキーマで検証して返す。 */
export function loadPlaceTables(): PlaceSeriesTable[] {
  return placeTableFiles().map((file) =>
    PlaceSeriesTableSchema.parse(JSON.parse(readFileSync(file, "utf-8")) as unknown),
  );
}

/** ID の場所の部分から、制度（rules）・断面の表（tables）などを置くフォルダ（data/ からの相対）を返す。 */
export function expectedDataDir(id: string, kind: "rules" | "tables" | "place_tables"): string {
  return path.join(path.dirname(expectedIndicatorDir(id)), kind);
}

/** 地図の形のデータ（data/countries/<国>/geo/、P6）のパスを、決まった順で返す。 */
export function geoFiles(): string[] {
  return nestedJsonFiles("geo").sort();
}

/** 公式の将来推計（data/countries/<国>/projections/、data/regions/<地域>/projections/、P7）のパス。 */
export function projectionFiles(): string[] {
  return nestedJsonFiles("projections").sort();
}

export function loadProjections(): ProjectionSeries[] {
  return projectionFiles().map((file) =>
    ProjectionSeriesSchema.parse(JSON.parse(readFileSync(file, "utf-8")) as unknown),
  );
}

/** 未来シナリオ（data/scenarios/<楽観・標準・悲観>.json、P7）。 */
export function loadScenarios(): ScenarioDefinition[] {
  return jsonFiles(path.join(DATA, "scenarios"))
    .filter((file) => path.basename(file) !== "branch_points.json")
    .sort()
    .map((file) =>
      ScenarioDefinitionSchema.parse(JSON.parse(readFileSync(file, "utf-8")) as unknown),
    );
}

/** 改変世界モードの分岐点（data/scenarios/branch_points.json、P7）。 */
export function loadBranchPoints(): BranchPoint[] {
  const file = path.join(DATA, "scenarios", "branch_points.json");
  return BranchPointListSchema.parse(JSON.parse(readFileSync(file, "utf-8")) as unknown)
    .branchPoints;
}

export function loadSpilloverRules(): SpilloverRule[] {
  return spilloverFiles().map((file) =>
    SpilloverRuleSchema.parse(JSON.parse(readFileSync(file, "utf-8")) as unknown),
  );
}

/** 年齢別の死亡率（data/countries/jp/mortality.json）。 */
export function loadMortality(): MortalityTable[] {
  const file = path.join(DATA, "countries", "jp", "mortality.json");
  return [MortalityTableSchema.parse(JSON.parse(readFileSync(file, "utf-8")) as unknown)];
}

/** 主人公が街を動かせる範囲の上限（data/regions/<地域>/influence_limits.json、D8）。 */
export function loadInfluenceLimits(): InfluenceLimits[] {
  // 都道府県だけのフォルダ（大阪府の jp-osaka）には、上限がない
  const dirs = Object.entries(REGION_DIRS).flatMap(([place, dir]) =>
    /^jp-\d{5}$/.test(place) ? [dir] : [],
  );
  return dirs
    .sort()
    .map((dir) =>
      InfluenceLimitsSchema.parse(
        JSON.parse(
          readFileSync(path.join(DATA, "regions", dir, "influence_limits.json"), "utf-8"),
        ) as unknown,
      ),
    );
}

/** ゲームと同じ data/ 一式（画面の loadWorldData と同じ中身）。 */
export function loadAllWorldData(version = "repo-data-test"): WorldData {
  return {
    version,
    eventCards: loadEventCards(),
    indicators: loadIndicators(),
    rules: loadRules(),
    tables: loadTables(),
    placeTables: loadPlaceTables(),
    projections: loadProjections(),
    scenarios: loadScenarios(),
    branchPoints: loadBranchPoints(),
    spilloverRules: loadSpilloverRules(),
    influenceLimits: loadInfluenceLimits(),
    mortality: loadMortality(),
  };
}

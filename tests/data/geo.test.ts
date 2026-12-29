/**
 * 地図の形のデータ（data/countries/jp/geo/、scripts/build_geo.py、P6）を確かめる。
 * - スキーマを通り、出典がすべて台帳にある（ルール1）
 * - 地価の表のすべての市区町村に境界がある（地図に出せない市区町村がない）
 * - 人口集中地区は、利用条件で同梱できる1995〜2020年だけ（1990年以前は非商用。data/TODO.md）
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  BasemapSchema,
  findUnknownSourceIds,
  GeoLayerSchema,
  SourceRegistrySchema,
  type GeoLayer,
} from "@toki/schema";
import { describe, expect, it } from "vitest";
import { DATA, geoFiles, loadPlaceTables } from "../support/load-data";

function readJson(file: string): unknown {
  return JSON.parse(readFileSync(file, "utf-8")) as unknown;
}

const registry = SourceRegistrySchema.parse(readJson(path.join(DATA, "sources.json")));
const files = geoFiles();
const layerFiles = files.filter((file) => path.basename(file) !== "basemap.json");
const layers: GeoLayer[] = layerFiles.map((file) => GeoLayerSchema.parse(readJson(file)));
const byId = new Map(layers.map((layer) => [layer.id, layer]));

describe("地図の形のデータ（data/countries/jp/geo/）", () => {
  it("境界・人口集中地区（1995〜2020年の5年ごと）・背景地図がそろっている", () => {
    expect(files.map((file) => path.basename(file)).sort()).toStrictEqual([
      "basemap.json",
      "did_1995.json",
      "did_2000.json",
      "did_2005.json",
      "did_2010.json",
      "did_2015.json",
      "did_2020.json",
      "municipal_boundaries.json",
    ]);
    for (const file of layerFiles) {
      const layer = byId.get(`jp.${path.basename(file, ".json")}`);
      expect(layer, file).toBeDefined();
    }
  });

  it("背景地図は地理院タイルで、出典の文面とリンク先がある（ルール7）", () => {
    const basemap = BasemapSchema.parse(readJson(path.join(DATA, "countries/jp/geo/basemap.json")));
    expect(basemap.tiles.pale.url).toContain("cyberjapandata.gsi.go.jp/xyz/pale/");
    expect(basemap.tiles.dem.encoding).toBe("gsi_dem_png");
    expect(basemap.attributionUrl).toBe("https://maps.gsi.go.jp/development/ichiran.html");
    expect(findUnknownSourceIds(registry, basemap.sources)).toStrictEqual([]);
  });

  it("すべての出典IDが台帳にある（ルール1）", () => {
    expect(
      findUnknownSourceIds(
        registry,
        layers.flatMap((layer) => layer.sources),
      ),
    ).toStrictEqual([]);
  });

  it("地価の表のすべての市区町村に境界がある", () => {
    const boundaries = byId.get("jp.municipal_boundaries");
    const codes = new Set(boundaries?.features.map((feature) => feature.properties.code));
    const land = loadPlaceTables().find(
      (table) => table.id === "jp.residential_land_price_by_municipality",
    );
    // 政令指定都市（市全体の平均）だけは、境界が区ごとにある（P13・P15・P16）
    const missing = Object.keys(land?.places ?? {}).filter((code) => !codes.has(code));
    expect(missing.toSorted()).toStrictEqual([
      "JP-01100",
      "JP-04100",
      "JP-11100",
      "JP-12100",
      "JP-14100",
      "JP-14130",
      "JP-14150",
      "JP-15100",
      "JP-22100",
      "JP-22130",
      "JP-23100",
      "JP-26100",
      "JP-27100",
      "JP-27140",
      "JP-28100",
      "JP-33100",
      "JP-34100",
      "JP-40100",
      "JP-40130",
      "JP-43100",
    ]);
    expect(codes.has("JP-27127")).toBe(true);
    const takarazuka = boundaries?.features.find((f) => f.properties.code === "JP-28214");
    expect(takarazuka?.properties).toMatchObject({ name: "宝塚市", parent: "兵庫県（関西）" });
  });

  it("人口集中地区の基準日は、その年の国勢調査の日（10月1日）", () => {
    for (const year of [1995, 2000, 2005, 2010, 2015, 2020]) {
      const layer = byId.get(`jp.did_${year}`);
      expect(layer?.referenceDate).toBe(`${year}-10-01`);
      expect(layer?.features.every((f) => (f.properties.population ?? 0) > 0)).toBe(true);
    }
  });
});

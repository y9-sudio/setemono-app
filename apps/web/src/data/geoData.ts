import {
  BasemapSchema,
  GeoLayerSchema,
  SpilloverRuleSchema,
  type Basemap,
  type GeoLayer,
  type SpilloverRule,
} from "@toki/schema";

/**
 * 地図の形のデータ（data/countries/jp/geo/、P6）。背景地図の設定は小さいので起動時に、境界と人口集中地区は
 * 大きい（2〜3MB）ので地図を開いたときに読み込む（別のファイルに分けて配る）。どれもスキーマで検証する。
 */

const basemapFiles = import.meta.glob<unknown>("../../../../data/countries/jp/geo/basemap.json", {
  eager: true,
  import: "default",
});
const layerFiles = import.meta.glob<unknown>(
  ["../../../../data/countries/jp/geo/*.json", "!../../../../data/countries/jp/geo/basemap.json"],
  { import: "default" },
);
const spilloverFiles = import.meta.glob<unknown>("../../../../data/spillover/*.json", {
  eager: true,
  import: "default",
});

export function loadBasemap(): Basemap {
  const [file] = Object.values(basemapFiles);
  return BasemapSchema.parse(file);
}

const cache = new Map<string, Promise<GeoLayer>>();

/** 形のデータを1つ読み込む（name はファイル名から .json を除いたもの。例："municipal_boundaries"、"did_2020"）。 */
export function loadGeoLayer(name: string): Promise<GeoLayer> {
  const cached = cache.get(name);
  if (cached !== undefined) return cached;
  const loader = layerFiles[`../../../../data/countries/jp/geo/${name}.json`];
  if (loader === undefined) return Promise.reject(new Error(`地図のデータ ${name} がありません`));
  const promise = loader().then((file) => GeoLayerSchema.parse(file));
  cache.set(name, promise);
  return promise;
}

/** 波及ルール（data/spillover/、P2）。海外ニュースの欄で使う。 */
export function loadSpilloverRules(): SpilloverRule[] {
  return Object.keys(spilloverFiles)
    .sort()
    .map((key) => SpilloverRuleSchema.parse(spilloverFiles[key]));
}

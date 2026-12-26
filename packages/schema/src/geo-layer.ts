import { z } from "zod";
import { IndicatorIdSchema, IsoDateSchema, NonEmptyStringSchema, PlaceCodeSchema } from "./common";
import { SourceRefSchema } from "./source";

/**
 * 地図ビュー（P6）の形のデータ。GeoJSON（RFC 7946）の FeatureCollection に、ほかのデータと同じ
 * 出典・種類・基準日の項目を足したもの。scripts/build_geo.py が data/countries/<国>/geo/ に書き出す。
 * 形はいま（基準日）のもので、過去の年も同じ形で表示する（合併の前の境界は持たない）。
 */

const PositionSchema = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const RingSchema = z
  .array(PositionSchema)
  .min(4)
  .refine((ring) => {
    const first = ring[0];
    const last = ring[ring.length - 1];
    return (
      first !== undefined && last !== undefined && first[0] === last[0] && first[1] === last[1]
    );
  }, "輪は最初と最後の点を同じにしてください");

export const MultiPolygonSchema = z.strictObject({
  type: z.literal("MultiPolygon"),
  coordinates: z.array(z.array(RingSchema).min(1)).min(1),
});

/** 地物の属性。code は場所コード（例："JP-28214"）。 */
export const GeoFeaturePropertiesSchema = z.strictObject({
  code: PlaceCodeSchema,
  /** 画面に出す名前（市区町村の境界、人口集中地区のその年の市区町村名） */
  name: NonEmptyStringSchema.optional(),
  /** 上の区分の名前（例："兵庫県（関西）"） */
  parent: NonEmptyStringSchema.optional(),
  /** 印を置く位置（一番大きい面の重心。経度・緯度） */
  center: PositionSchema.optional(),
  /** 範囲（西・南・東・北） */
  bbox: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
  /** 人口（人口集中地区の、その地区の人口） */
  population: z.number().int().nonnegative().optional(),
});
export type GeoFeatureProperties = z.infer<typeof GeoFeaturePropertiesSchema>;

export const GeoFeatureSchema = z.strictObject({
  type: z.literal("Feature"),
  properties: GeoFeaturePropertiesSchema,
  geometry: MultiPolygonSchema,
});
export type GeoFeature = z.infer<typeof GeoFeatureSchema>;

export const GeoLayerSchema = z.strictObject({
  id: IndicatorIdSchema,
  title: NonEmptyStringSchema,
  /** 形のデータは史実（統計・行政の記録）だけ */
  kind: z.literal("fact"),
  /** 形の基準日（例：境界は "2025-01-01"、人口集中地区は国勢調査の "2020-10-01"） */
  referenceDate: IsoDateSchema,
  sources: z.array(SourceRefSchema).min(1),
  note: NonEmptyStringSchema.optional(),
  type: z.literal("FeatureCollection"),
  features: z.array(GeoFeatureSchema).min(1),
});
export type GeoLayer = z.infer<typeof GeoLayerSchema>;

const TileSetSchema = z.strictObject({
  /** XYZ タイルの URL のひな形（{z}/{x}/{y}） */
  url: z
    .string()
    .regex(
      /^https:\/\/[^\s]+\{z\}\/\{x\}\/\{y\}\.png$/,
      "XYZ タイルの https の URL にしてください",
    ),
  minZoom: z.number().int().min(0).max(24),
  maxZoom: z.number().int().min(0).max(24),
  tileSize: z.literal(256),
  /** 標高タイルの数値の入れ方（地理院の標高 PNG：x＝2¹⁶R＋2⁸G＋B、x×0.01m。2²³ は値なし） */
  encoding: z.literal("gsi_dem_png").optional(),
});

/** 背景地図（画面がその場で読み込むタイル）。タイル自体はリポジトリに置かない。 */
export const BasemapSchema = z.strictObject({
  id: IndicatorIdSchema,
  title: NonEmptyStringSchema,
  kind: z.literal("fact"),
  /** 見本のタイルで取れることを確かめた日 */
  referenceDate: IsoDateSchema,
  sources: z.array(SourceRefSchema).min(1),
  note: NonEmptyStringSchema.optional(),
  tiles: z.strictObject({ pale: TileSetSchema, dem: TileSetSchema }),
  /** 地図の上に出す出典の文面と、リンク先（規約が求めるもの） */
  attribution: NonEmptyStringSchema,
  attributionUrl: z.url(),
  /** 小縮尺（ズームレベル5〜8）の淡色地図を使うときに合わせて出す出所 */
  smallScaleAttribution: NonEmptyStringSchema,
});
export type Basemap = z.infer<typeof BasemapSchema>;

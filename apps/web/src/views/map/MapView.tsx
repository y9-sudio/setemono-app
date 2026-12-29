import type { GameState, ProtagonistState, SimulationContext } from "@toki/engine";
import type { Basemap, EventCard, GeoLayer } from "@toki/schema";
import { homePlaceName } from "../../game/homePlaces";
import type { FeatureCollection } from "geojson";
import type * as MapLibre from "maplibre-gl";
import type { GeoJSONSource, Map as MapLibreMap, Marker, StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { loadGeoLayer } from "../../data/geoData";
import { KindBadge } from "../dashboard/badges";
import { yen } from "../dashboard/format";
import { GSI_DEM_PROTOCOL, loadGsiDemTile } from "./gsiDem";
import {
  didYearFor,
  HEIGHT_PER_SQRT_YEN,
  eventMarkers,
  groupMarkers,
  homeMarker,
  landPriceStates,
  NO_DATA_COLOR,
  PRICE_COLOR_STOPS,
  SCENARIO_COLOR_STOPS,
  HOME_ZOOM,
  positionOf,
  VIEWPOINTS,
  type MapMarker,
  type MarkerGroup,
  type Position,
  type ViewpointId,
} from "./mapModel";

/**
 * 地図ビュー（P6、D9）。地理院タイルの淡色地図と地形の起伏の上に、市区町村の地価を高さと色で立ち上げ、
 * 人口集中地区・出来事カード・主人公の住まいを重ねる。年を動かすと地価・人口集中地区・印が変わる。
 * 地図のライブラリ（MapLibre）はブラウザの中でだけ読み込む（サーバーでの描画やテストでは地図の枠だけを出す）。
 */

type MapLibreModule = typeof MapLibre;

interface Layers {
  readonly land: boolean;
  readonly flat: boolean;
  readonly did: boolean;
  readonly events: boolean;
  readonly home: boolean;
  readonly terrain: boolean;
}

const LAYER_LABELS: Readonly<Record<keyof Layers, string>> = {
  land: "地価",
  flat: "地価を平面で（高さなし）",
  did: "人口集中地区",
  events: "出来事",
  home: "主人公の住まい",
  terrain: "地形の起伏",
};

/** 左の凡例の幅（px。styles.css の .map-panel と余白） */
const LEGEND_WIDTH = 300;
const EMPTY: FeatureCollection = { type: "FeatureCollection", features: [] };
const KSJ_BOUNDARY = "https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html";
const KSJ_DID = "https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-A16-2020.html";

function link(url: string, text: string): string {
  return `<a href="${url}" target="_blank" rel="noreferrer">${text}</a>`;
}

function buildStyle(basemap: Basemap, boundaries: GeoLayer): StyleSpecification {
  const dem = {
    type: "raster-dem" as const,
    tiles: [`${GSI_DEM_PROTOCOL}://${basemap.tiles.dem.url}`],
    tileSize: basemap.tiles.dem.tileSize,
    minzoom: basemap.tiles.dem.minZoom,
    maxzoom: basemap.tiles.dem.maxZoom,
    encoding: "terrarium" as const,
  };
  return {
    version: 8,
    sources: {
      pale: {
        type: "raster",
        tiles: [basemap.tiles.pale.url],
        tileSize: basemap.tiles.pale.tileSize,
        minzoom: basemap.tiles.pale.minZoom,
        maxzoom: basemap.tiles.pale.maxZoom,
        attribution: link(basemap.attributionUrl, basemap.attribution),
      },
      terrain: dem,
      hillshade: dem,
      municipalities: {
        type: "geojson",
        data: boundaries as unknown as FeatureCollection,
        promoteId: "code",
        attribution: `${link(KSJ_BOUNDARY, "国土数値情報（行政区域データ）")}（国土交通省）を加工して作成`,
      },
      did: {
        type: "geojson",
        data: EMPTY,
        attribution: `${link(KSJ_DID, "国土数値情報（人口集中地区データ）")}（国土交通省）を加工して作成`,
      },
    },
    layers: [
      { id: "background", type: "background", paint: { "background-color": "#eef2f5" } },
      { id: "pale", type: "raster", source: "pale" },
      {
        id: "hillshade",
        type: "hillshade",
        source: "hillshade",
        paint: { "hillshade-exaggeration": 0.35, "hillshade-shadow-color": "#5b6470" },
      },
      {
        id: "did-fill",
        type: "fill",
        source: "did",
        paint: { "fill-color": "#2563eb", "fill-opacity": 0.35 },
      },
      {
        id: "did-line",
        type: "line",
        source: "did",
        paint: { "line-color": "#1d4ed8", "line-width": 0.8 },
      },
      {
        id: "municipal-line",
        type: "line",
        source: "municipalities",
        paint: { "line-color": "#6b7280", "line-width": 0.4, "line-opacity": 0.7 },
      },
      {
        id: "land",
        type: "fill-extrusion",
        source: "municipalities",
        paint: {
          "fill-extrusion-color": ["coalesce", ["feature-state", "color"], NO_DATA_COLOR],
          "fill-extrusion-height": ["coalesce", ["feature-state", "height"], 0],
          "fill-extrusion-opacity": 0.78,
        },
      },
      {
        id: "selected-line",
        type: "line",
        source: "municipalities",
        filter: ["==", ["get", "code"], ""],
        paint: { "line-color": "#111827", "line-width": 2.5 },
      },
    ],
  };
}

function markerElement(group: MarkerGroup): HTMLElement {
  const top = group.markers[0];
  const element = document.createElement("div");
  element.className = `map-marker map-marker-${top?.kind ?? "event"}${top?.current === true ? " current" : ""}`;
  element.title = group.markers.map((marker) => marker.label).join("\n");
  const dot = document.createElement("span");
  dot.className = "dot";
  element.append(dot);
  const shown = group.markers.filter((marker) => marker.current || marker.kind === "home");
  if (shown.length > 0) {
    const label = document.createElement("span");
    label.className = "label";
    for (const marker of shown) {
      const line = document.createElement("span");
      line.className = `line line-${marker.kind}`;
      line.textContent = marker.label;
      label.append(line);
    }
    element.append(label);
  }
  return element;
}

export function MapView({
  ctx,
  basemap,
  year,
  state,
  protagonist,
  cards,
  onEstimateHouse,
}: {
  readonly ctx: SimulationContext;
  readonly basemap: Basemap;
  readonly year: number;
  /** その年の状態（主人公の影響で変わった地価を出すため） */
  readonly state: GameState;
  readonly protagonist: ProtagonistState;
  readonly cards: readonly EventCard[];
  /** 選んだ市区町村で家の見積もりをする（ズームインの欄へ移る） */
  readonly onEstimateHouse?: (place: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const moduleRef = useRef<MapLibreModule | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const [ready, setReady] = useState(false);
  const [boundaries, setBoundaries] = useState<GeoLayer | null>(null);
  // 読み込んだ人口集中地区（どの国勢調査の年のものか）
  const [loadedDid, setLoadedDid] = useState<{ year: number; layer: GeoLayer } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const homePlace = ctx.initial.homePlace;
  /** 地図を開いたときの舞台。はじめからその街を映し、使わない場所の地図を読み込まない（P16）。 */
  const [firstHome] = useState(homePlace);
  const [zoom, setZoom] = useState<number>(HOME_ZOOM);
  const [layers, setLayers] = useState<Layers>({
    land: true,
    flat: false,
    did: true,
    events: true,
    home: true,
    terrain: true,
  });
  const didYear = didYearFor(year);
  const did = didYear !== null && loadedDid?.year === didYear ? loadedDid.layer : null;

  useEffect(() => {
    loadGeoLayer("municipal_boundaries").then(setBoundaries, (e: unknown) => {
      setError(e instanceof Error ? e.message : String(e));
    });
  }, []);

  useEffect(() => {
    if (didYear === null) return;
    let alive = true;
    loadGeoLayer(`did_${String(didYear)}`).then(
      (layer) => {
        if (alive) setLoadedDid({ year: didYear, layer });
      },
      (e: unknown) => {
        setError(e instanceof Error ? e.message : String(e));
      },
    );
    return () => {
      alive = false;
    };
  }, [didYear]);

  // 地図を作る（境界を読み込んだ後に1回）
  useEffect(() => {
    const element = container.current;
    if (element === null || boundaries === null) return;
    let disposed = false;
    let map: MapLibreMap | null = null;
    // 地図の計算を受け持つワーカーのファイルは、URL を渡して読み込ませる（Vite の事前の束ね直しで相対パスが変わるため）
    Promise.all([
      import("maplibre-gl"),
      import("maplibre-gl/dist/maplibre-gl-worker.mjs?url"),
    ]).then(
      ([maplibre, worker]) => {
        if (disposed) return;
        maplibre.setWorkerUrl(worker.default);
        moduleRef.current = maplibre;
        maplibre.removeProtocol(GSI_DEM_PROTOCOL);
        maplibre.addProtocol(GSI_DEM_PROTOCOL, loadGsiDemTile);
        const center = positionOf(boundaries, firstHome) ?? VIEWPOINTS.kansai.center;
        map = new maplibre.Map({
          container: element,
          style: buildStyle(basemap, boundaries),
          center: [...center],
          zoom: HOME_ZOOM,
          pitch: 55,
          bearing: -15,
          maxPitch: 75,
          minZoom: 5,
          attributionControl: { compact: false },
        });
        map.addControl(new maplibre.NavigationControl({ visualizePitch: true }), "top-right");
        // 左の凡例に隠れない範囲の真ん中を、地図の中心にする
        if (element.clientWidth >= 2 * LEGEND_WIDTH - 60) map.setPadding({ left: LEGEND_WIDTH });
        map.on("zoomend", () => {
          if (map !== null) setZoom(map.getZoom());
        });
        map.on("load", () => {
          mapRef.current = map;
          setReady(true);
        });
        map.on("click", "land", (event) => {
          const code: unknown = event.features?.[0]?.properties["code"];
          setSelected(typeof code === "string" ? code : null);
        });
        map.on("mouseenter", "land", () => {
          if (map !== null) map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", "land", () => {
          if (map !== null) map.getCanvas().style.cursor = "";
        });
      },
      (e: unknown) => {
        setError(e instanceof Error ? e.message : String(e));
      },
    );
    return () => {
      disposed = true;
      for (const marker of markersRef.current) marker.remove();
      markersRef.current = [];
      map?.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, [basemap, boundaries, firstHome]);

  // 舞台の市を真ん中に見せる（始めたときと、市を選び直したとき）
  useEffect(() => {
    if (!ready || boundaries === null) return;
    const center = positionOf(boundaries, homePlace);
    if (center !== null) mapRef.current?.jumpTo({ center: [...center], zoom: HOME_ZOOM });
  }, [ready, boundaries, homePlace]);

  const states = useMemo(
    () => (boundaries === null ? [] : landPriceStates(ctx, boundaries, year, state)),
    [ctx, boundaries, year, state],
  );

  // その年の地価（高さ・色）
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || map === null) return;
    for (const state of states) {
      map.setFeatureState(
        { source: "municipalities", id: state.code },
        { height: layers.flat ? 0 : state.height, color: state.color },
      );
    }
  }, [ready, states, layers.flat]);

  // その年の人口集中地区
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || map === null) return;
    // setData は形を作り直し終えたときに終わる Promise を返す（待たなくてよい）
    void map.getSource<GeoJSONSource>("did")?.setData(did ?? EMPTY);
  }, [ready, did]);

  // 表示する層・地形
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || map === null) return;
    const visibility = (on: boolean) => (on ? "visible" : "none");
    map.setLayoutProperty("land", "visibility", visibility(layers.land));
    map.setLayoutProperty("did-fill", "visibility", visibility(layers.did));
    map.setLayoutProperty("did-line", "visibility", visibility(layers.did));
    map.setLayoutProperty("hillshade", "visibility", visibility(layers.terrain));
    map.setTerrain(layers.terrain ? { source: "terrain", exaggeration: 1.5 } : null);
  }, [ready, layers]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || map === null) return;
    map.setFilter("selected-line", ["==", ["get", "code"], selected ?? ""]);
  }, [ready, selected]);

  // 出来事と主人公の住まいの印
  useEffect(() => {
    const map = mapRef.current;
    const maplibre = moduleRef.current;
    if (!ready || map === null || maplibre === null || boundaries === null) return;
    for (const marker of markersRef.current) marker.remove();
    const markers: MapMarker[] = [];
    if (layers.events) markers.push(...eventMarkers(cards, boundaries, year, homePlace));
    if (layers.home) {
      const home = homeMarker(boundaries, protagonist, homePlace);
      if (home !== null) markers.push(home);
    }
    markersRef.current = groupMarkers(markers).map((group) =>
      new maplibre.Marker({ element: markerElement(group), anchor: "bottom" })
        .setLngLat([...group.position])
        .addTo(map),
    );
  }, [ready, boundaries, cards, year, protagonist, homePlace, layers]);

  const flyTo = (center: Position, zoomTo: number) => {
    mapRef.current?.flyTo({ center: [...center], zoom: zoomTo, pitch: 55, bearing: -15 });
  };
  const homeCenter = boundaries === null ? null : positionOf(boundaries, homePlace);

  const selectedFeature = boundaries?.features.find((f) => f.properties.code === selected);
  const selectedState = states.find((state) => state.code === selected);
  const hasScenario = states.some((state) => state.kind === "scenario");
  const hasFact = states.some((state) => state.kind === "fact");
  // 改変世界の値（主人公の影響で動いた過去の地価、改変した物価で延ばした未来の地価）
  const hasCounterfactual = states.some((state) => state.kind === "counterfactual");
  // 主人公の影響（D8）で動いた地価。色は金額で塗るので、もとの値でないことを凡例に書く
  const altered = states.filter((state) => state.altered);
  const extended = states.some((state) => state.extended);
  const stops = extended ? SCENARIO_COLOR_STOPS : PRICE_COLOR_STOPS;

  return (
    <section className="map-wrap" aria-label="地図">
      <div ref={container} className="map" />
      {!ready && error === null && <p className="map-loading">地図を読み込んでいます…</p>}
      {error !== null && <p className="map-loading negative">地図を表示できません：{error}</p>}

      <details className="map-panel map-legend" open>
        <summary>
          <strong>{year}年の地図</strong>（凡例・表示の切り替え）
        </summary>
        <div className="viewpoints">
          {homeCenter !== null && (
            <button
              type="button"
              onClick={() => {
                flyTo(homeCenter, HOME_ZOOM);
              }}
            >
              {homePlaceName(homePlace)}
            </button>
          )}
          {(Object.keys(VIEWPOINTS) as ViewpointId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                flyTo(VIEWPOINTS[id].center, VIEWPOINTS[id].zoom);
              }}
            >
              {VIEWPOINTS[id].label}
            </button>
          ))}
        </div>
        {(Object.keys(LAYER_LABELS) as (keyof Layers)[]).map((key) => (
          <label key={key} className="toggle">
            <input
              type="checkbox"
              checked={layers[key]}
              onChange={(e) => {
                setLayers({ ...layers, [key]: e.target.checked });
              }}
            />
            {LAYER_LABELS[key]}
          </label>
        ))}
        <p className="small">
          住宅地の平均価格（円/m²） {hasFact && <KindBadge kind="fact" />}{" "}
          {hasCounterfactual && <KindBadge kind="counterfactual" />}{" "}
          {hasScenario && <KindBadge kind="scenario" />}
        </p>
        <ul className="color-stops">
          {stops.map(([threshold, color]) => (
            <li key={threshold}>
              <span className="swatch" style={{ background: color }} />
              {threshold.toLocaleString("ja-JP")}〜
            </li>
          ))}
          <li>
            <span className="swatch" style={{ background: NO_DATA_COLOR }} />
            データなし
          </li>
        </ul>
        {altered.length > 0 && (
          <p className="small warn">
            {altered
              .map((a) => boundaries?.features.find((f) => f.properties.code === a.code))
              .map((f) => f?.properties.name ?? "")
              .join("・")}
            は、主人公の影響で{extended ? "もとのシナリオ" : "史実"}から変わった値で塗っています。
          </p>
        )}
        {!hasFact && !extended && (
          <p className="small warn">地価のデータは1983年から（それより前は灰色）。</p>
        )}
        {extended && (
          <p className="small warn">
            2026年以降の地価は仮定で延ばした値（直近10年の伸びを20年かけて弱め、その後は物価と同じ率で動く）。紫で表示。
          </p>
        )}
        <p className="small">
          人口集中地区：
          {didYear === null ? (
            <span className="warn">
              1995年より前は出せません（データの利用条件が非商用で、同梱できないため）
            </span>
          ) : (
            <>
              {didYear}年の国勢調査 <KindBadge kind="fact" />
              {year > 2020 && "（2020年が最新）"}
            </>
          )}
        </p>
        <p className="small muted">
          高さ ＝ 地価の平方根 × {HEIGHT_PER_SQRT_YEN}
          m（表示の決まり）。境界は2025年のもの（合併の前の境界は使わない）。勤め先は場所のデータがないので地図に出しません。
        </p>
      </details>

      {zoom < 9 && (
        <p className="map-small-scale">小縮尺の地図の出所：{basemap.smallScaleAttribution}</p>
      )}

      {selectedFeature !== undefined && (
        <div className="map-panel map-selected">
          <button
            type="button"
            className="close"
            aria-label="閉じる"
            onClick={() => {
              setSelected(null);
            }}
          >
            ×
          </button>
          <strong>
            {selectedFeature.properties.name}（{selectedFeature.properties.parent}）
          </strong>
          <p className="small">
            {year}年の住宅地の平均価格：
            {selectedState?.value === null || selectedState === undefined ? (
              <span className="muted">データなし</span>
            ) : (
              <>
                {yen(selectedState.value)}/m²{" "}
                {selectedState.kind !== null && <KindBadge kind={selectedState.kind} />}
              </>
            )}
          </p>
          {onEstimateHouse !== undefined && selected !== null && (
            <button
              type="button"
              onClick={() => {
                onEstimateHouse(selected);
              }}
            >
              ここで家の見積もりをする
            </button>
          )}
        </div>
      )}
    </section>
  );
}

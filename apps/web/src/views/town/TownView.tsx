import type { ProtagonistState, SimulationContext, YearRecord } from "@toki/engine";
import { LAND_PRICE_TABLE_ID, landPriceAt, placeSeriesAt } from "@toki/engine";
import type { EventCard, IndicatorSeries } from "@toki/schema";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { KindBadge } from "../dashboard/badges";
import { colorOf, NO_DATA_COLOR } from "../map/mapModel";
import { FIGURE_COLORS, LOOK_LABELS } from "./townColors";
import { SceneBoundary } from "./SceneBoundary";
import { buildTown, type Look, type TownRow } from "./townModel";

/** 3D のライブラリは大きいので、街並みを開いたときに読み込む。 */
const TownScene = lazy(() => import("./TownScene"));

const PLAY_INTERVAL_MS = 450;

function LegendRow({ row, year }: { readonly row: TownRow; readonly year: number }) {
  return (
    <li>
      <strong>{row.label}</strong>：{row.models}
      <br />
      <span className="small">
        {row.value === null ? (
          <span className="badge badge-nodata">データなし</span>
        ) : (
          <>
            {row.value}
            {row.basis !== null && (
              <>
                {" "}
                <KindBadge kind={row.basis.kind} />
                {row.basis.year !== year && `（${String(row.basis.year)}年の値）`}
              </>
            )}
          </>
        )}
        {row.influence !== null && <span className="influence"> 主人公の影響 {row.influence}</span>}
        {row.note !== null && <span className="warn"> {row.note}</span>}
      </span>
    </li>
  );
}

export function TownView({
  ctx,
  records,
  year,
  protagonist,
  cards,
  meta,
  placeName,
  lastYear,
  onYear,
}: {
  readonly ctx: SimulationContext;
  readonly records: readonly YearRecord[];
  readonly year: number;
  readonly protagonist: ProtagonistState;
  readonly cards: readonly EventCard[];
  readonly meta: ReadonlyMap<string, IndicatorSeries>;
  readonly placeName: string;
  readonly lastYear: number;
  readonly onYear: (year: number) => void;
}) {
  const homePlace = ctx.initial.homePlace;
  const { town, sidewalk } = useMemo(() => {
    const state = records.find((record) => record.year === year)?.state;
    const landPrice = landPriceAt(ctx, homePlace, year, state) ?? null;
    const originalLandPrice =
      placeSeriesAt(ctx, LAND_PRICE_TABLE_ID, homePlace, year, "growth") ?? null;
    return {
      town: buildTown({
        records,
        year,
        homePlace,
        cpi: meta.get("jp.cpi"),
        landPrice,
        originalLandPrice,
        protagonist,
      }),
      // 色の系統（史実か未来か）は、もとの値の種類で決める
      sidewalk:
        landPrice === null || originalLandPrice === null
          ? NO_DATA_COLOR
          : colorOf(landPrice.value, originalLandPrice.kind),
    };
  }, [ctx, records, year, homePlace, meta, protagonist]);
  const added = town.addedShops > 0 || town.homes.some((home) => home.added);

  const [playing, setPlaying] = useState(false);
  const running = playing && year < lastYear;
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => {
      onYear(year + 1);
    }, PLAY_INTERVAL_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [running, year, onYear]);

  const events = cards.filter(
    (card) =>
      (card.layer === "region" || card.layer === "local") &&
      homePlace.startsWith(card.place) &&
      Number(card.date.slice(0, 4)) === year,
  );
  const looks = [...new Set<Look>([town.homesLook, town.shopsLook, town.hallLook])];
  const protagonistLabel = town.protagonistOwns ? "主人公の家（持ち家）" : "主人公の住まい";

  return (
    <section className="map-wrap town-wrap" aria-label="街並み">
      <SceneBoundary>
        <Suspense fallback={<p className="map-loading">街並みを読み込んでいます…</p>}>
          <TownScene town={town} sidewalk={sidewalk} protagonistLabel={protagonistLabel} />
        </Suspense>
      </SceneBoundary>
      <div className="town-blur town-blur-top" />
      <div className="town-blur town-blur-bottom" />

      <details className="map-panel map-legend" open>
        <summary>
          <strong>
            {year}年の{placeName}（模型）
          </strong>
        </summary>
        <p className="small warn">
          統計の値の分だけ模型を置いた街です。実際の街路や建物の場所ではありません。
        </p>
        <button
          type="button"
          onClick={() => {
            if (!running && year >= lastYear) return;
            setPlaying(!running);
          }}
        >
          {running ? "⏸ 止める" : "▶ 年を進める"}
        </button>
        <ul className="town-rows">
          {town.rows.map((row) => (
            <LegendRow key={row.id} row={row} year={year} />
          ))}
        </ul>
        <p className="small">
          {(
            [
              ["child", "子ども"],
              ["working", "15〜64歳"],
              ["elderly", "65歳以上"],
            ] as const
          ).map(([age, label]) => (
            <span key={age} className="town-key">
              <span className="swatch" style={{ background: FIGURE_COLORS[age] }} />
              {label}
            </span>
          ))}
        </p>
        <p className="small muted">
          建物の色{" "}
          {[
            ...looks.map((look) => LOOK_LABELS[look]),
            ...(added ? ["緑：主人公の影響で増えた分"] : []),
          ].join("、")}
          。置く場所・屋根の色・山・川・木は飾り。
        </p>
      </details>

      {(events.length > 0 || town.protagonistHome === "elsewhere") && (
        <div className="map-panel town-events">
          {town.protagonistHome === "elsewhere" && (
            <p className="small">
              主人公は{protagonist.home?.price.placeName ?? "別の市"}に住んでいます（この街の外）。
            </p>
          )}
          {events.map((card) => (
            <p key={card.id} className="small">
              <strong>{card.title}</strong> <KindBadge kind={card.kind} />
            </p>
          ))}
        </div>
      )}
    </section>
  );
}

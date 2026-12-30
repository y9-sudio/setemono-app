import {
  createInitialState,
  ENGINE_VERSION,
  playFromYearOf,
  runSimulation,
  type GameState,
  type SimulationContext,
  type WorldData,
  type YearRecord,
} from "@toki/engine";
import {
  MVP_LIMITS,
  type EventCard,
  type IndicatorSeries,
  type InitialConditions,
  type SaveSlot,
  type SourceRecord,
} from "@toki/schema";
import { useEffect, useMemo, useRef, useState } from "react";
import { loadBasemap, loadSpilloverRules } from "./data/geoData";
import { DATA_VERSION, loadLeadLags, loadSources, loadWorldData } from "./data/worldData";
import { deleteSlot, listSlots, putSlot, storeAvailable } from "./game/saveStore";
import {
  branchChoices,
  describeSession,
  newSlot,
  sessionOf,
  slotCompatibility,
  type Session,
} from "./game/session";
import {
  setAllocation,
  setBusinessMove,
  setEventResponse,
  setHousePurchase,
  setJobApplication,
  setTownAction,
} from "./game/choices";
import {
  DEFAULT_HOME_PLACE,
  HOME_PLACE_GROUPS,
  HOME_PLACES,
  homePlaceName,
} from "./game/homePlaces";
import { firstShownYear, startOptions, withBirthYear } from "./game/start";
import { ComparisonPanel } from "./views/dashboard/ComparisonPanel";
import { EraNotice, LockedNotice } from "./views/dashboard/EraNotice";
import { IndicatorsPanel } from "./views/dashboard/IndicatorsPanel";
import { CreditsPanel, RulesPanel } from "./views/dashboard/InfoPanels";
import { MoneyPanel } from "./views/dashboard/MoneyPanel";
import { StatusPanel } from "./views/dashboard/StatusPanel";
import { TownIndustryPanel } from "./views/dashboard/TownIndustryPanel";
import { TownWorkPanel } from "./views/dashboard/TownWorkPanel";
import { InfluencePanel } from "./views/influence/InfluencePanel";
import { LifeSummaryPanel } from "./views/summary/LifeSummaryPanel";
import { MapView } from "./views/map/MapView";
import { OverseasNewsPanel } from "./views/news/OverseasNewsPanel";
import { TownView } from "./views/town/TownView";
import { FactCardsPanel } from "./views/timeline/FactCardsPanel";
import { YearLogList } from "./views/timeline/YearLogList";
import { AllocationEditor } from "./views/turn/AllocationEditor";
import { EventPanel } from "./views/turn/EventPanel";
import { HousePurchasePanel } from "./views/zoom/HousePurchasePanel";
import { JobPanel } from "./views/zoom/JobPanel";
import { ComparePanel, type CompareCandidate, type Resolved } from "./views/compare/ComparePanel";
import { SavesPanel } from "./views/saves/SavesPanel";
import { WorldSettingsPanel } from "./views/world/WorldSettingsPanel";

const SOURCES = loadSources();
const SOURCE_BY_ID: ReadonlyMap<string, SourceRecord> = new Map(SOURCES.map((s) => [s.id, s]));
const BASEMAP = loadBasemap();
const SPILLOVER_RULES = loadSpilloverRules();
const LEAD_LAGS = loadLeadLags();
const DEFAULT_BIRTH_YEAR = 1980;

function initialConditions(birthYear: number): InitialConditions {
  return {
    mode: "historical",
    futureScenario: "standard",
    birthYear,
    homePlace: DEFAULT_HOME_PLACE,
    startYear: MVP_LIMITS.startYear,
    endYear: MVP_LIMITS.endYearMax,
  };
}

const CURRENT_ID = "current";

type Simulated =
  | { readonly records: YearRecord[]; readonly error: null }
  | { readonly records: null; readonly error: string };

function simulate(session: Session, world: WorldData): Simulated {
  try {
    return { records: runSimulation(session, world), error: null };
  } catch (error) {
    return { records: null, error: error instanceof Error ? error.message : String(error) };
  }
}

function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const BIRTH_YEARS = Array.from(
  { length: MVP_LIMITS.birthYearMax - MVP_LIMITS.birthYearMin + 1 },
  (_, i) => MVP_LIMITS.birthYearMin + i,
);

const TABS = {
  life: "主人公",
  money: "お金",
  zoom: "ズームイン",
  influence: "街への影響",
  timeline: "年表",
  cards: "事実カード",
  news: "海外ニュース",
  indicators: "指標",
  world: "世界",
  saves: "セーブ",
  info: "決まり・出典",
} as const;
type TabId = keyof typeof TABS;

/** はじめの舞台のデータを読み込んでから、ゲームを始める（P16）。 */
export function App() {
  const [world, setWorld] = useState<WorldData | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    loadWorldData([DEFAULT_HOME_PLACE]).then(
      (loaded) => {
        if (!cancelled) setWorld(loaded);
      },
      (error: unknown) => {
        if (!cancelled) setProblem(String(error));
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);
  if (world !== null) return <Game firstWorld={world} />;
  return (
    <main className="app">
      <h1>時の街（仮称）</h1>
      {problem === null ? (
        <p role="status">データを読み込んでいます…</p>
      ) : (
        <p className="negative" role="alert">
          データを読み込めませんでした（{problem}）。ページを開き直してください。
        </p>
      )}
    </main>
  );
}

/** ゲームの本体。firstWorld は、はじめの舞台（DEFAULT_HOME_PLACE）のデータ。ほかの舞台の分は、選んだときに足す。 */
export function Game({ firstWorld }: { readonly firstWorld: WorldData }) {
  const [world, setWorld] = useState(firstWorld);
  const loadedPlaces = useRef<ReadonlySet<string>>(new Set([DEFAULT_HOME_PLACE]));
  const [loading, setLoading] = useState(false);
  const [loadProblem, setLoadProblem] = useState<string | null>(null);
  /** その舞台（複数可）のデータをそろえてから続ける。読み込みの間は、上の欄を動かせないようにする。 */
  const withPlaces = (places: readonly string[], next: () => void) => {
    if (loading) return;
    setLoadProblem(null);
    if (places.every((place) => loadedPlaces.current.has(place))) {
      next();
      return;
    }
    const all = new Set([...loadedPlaces.current, ...places]);
    setLoading(true);
    loadWorldData([...all])
      .then(
        (loaded) => {
          loadedPlaces.current = all;
          setWorld(loaded);
          next();
        },
        (error: unknown) => {
          setLoadProblem(`街のデータを読み込めませんでした：${String(error)}`);
        },
      )
      .finally(() => {
        setLoading(false);
      });
  };
  const cards: ReadonlyMap<string, EventCard> = useMemo(
    () => new Map(world.eventCards.map((card) => [card.id, card])),
    [world],
  );
  const indicatorMeta: ReadonlyMap<string, IndicatorSeries> = useMemo(
    () => new Map((world.indicators ?? []).map((series) => [series.id, series])),
    [world],
  );
  const [session, setSession] = useState<Session>({
    initial: initialConditions(DEFAULT_BIRTH_YEAR),
    seed: 1,
    choices: [],
  });
  const { initial, seed, choices } = session;
  const birthYear = initial.birthYear;
  const placeName = homePlaceName(initial.homePlace);
  const playFromYear = playFromYearOf(initial);
  const starts = startOptions(birthYear);
  const setChoices = (next: Session["choices"]) => {
    setSession({ ...session, choices: next });
  };
  const [year, setYear] = useState(firstShownYear(initialConditions(DEFAULT_BIRTH_YEAR)));
  const [tab, setTab] = useState<TabId>("life");
  const [view, setView] = useState<"play" | "compare">("play");
  const [scene, setScene] = useState<"map" | "town">("map");
  const [suggestedPlace, setSuggestedPlace] = useState<string | undefined>(undefined);
  const [slots, setSlots] = useState<SaveSlot[]>([]);
  const [currentSlotId, setCurrentSlotId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [compareWith, setCompareWith] = useState<{ a?: string; b?: string }>({});
  const simulated = useMemo(() => simulate(session, world), [session, world]);
  const ctx: SimulationContext = useMemo(
    () => ({ initial, seed, data: world, lifeEventRules: [] }),
    [initial, seed, world],
  );
  const available = storeAvailable();
  const slotRecords = useRef(new Map<string, Resolved>());

  const reloadSlots = async () => {
    const loaded = await listSlots();
    setSlots(loaded.slots);
    if (loaded.unreadable > 0) {
      setSaveStatus(
        `形の合わないセーブが ${String(loaded.unreadable)} 件あり、一覧に出していません。`,
      );
    }
  };
  useEffect(() => {
    if (!available) return;
    let cancelled = false;
    listSlots().then(
      (loaded) => {
        if (cancelled) return;
        setSlots(loaded.slots);
        if (loaded.unreadable > 0) {
          setSaveStatus(
            `形の合わないセーブが ${String(loaded.unreadable)} 件あり、一覧に出していません。`,
          );
        }
      },
      (error: unknown) => {
        if (!cancelled) setSaveStatus(`セーブを読めませんでした：${String(error)}`);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [available]);

  const restart = (nextInitial: InitialConditions, nextSeed: number) => {
    setSession({ initial: nextInitial, seed: nextSeed, choices: [] });
    setCurrentSlotId(null);
    setSuggestedPlace(undefined);
    setYear(firstShownYear(nextInitial));
  };

  const store = async (slot: SaveSlot, message: string) => {
    try {
      await putSlot(slot);
      slotRecords.current.delete(slot.id);
      await reloadSlots();
      setSaveStatus(message);
    } catch (error) {
      setSaveStatus(`セーブできませんでした：${String(error)}`);
    }
  };
  const now = () => new Date().toISOString();
  const saveAs = async (name: string): Promise<SaveSlot> => {
    const slot = newSlot(session, { id: newId(), name, savedAt: now(), dataVersion: DATA_VERSION });
    await store(slot, `「${name}」をセーブしました。`);
    setCurrentSlotId(slot.id);
    return slot;
  };
  const overwrite = async () => {
    const current = slots.find((slot) => slot.id === currentSlotId);
    if (current === undefined) return;
    const { parentId, branchYear } = current;
    const slot = newSlot(session, {
      id: current.id,
      name: current.name,
      savedAt: now(),
      dataVersion: DATA_VERSION,
      ...(parentId === undefined || branchYear === undefined
        ? {}
        : { parent: { id: parentId, branchYear } }),
    });
    await store(slot, `「${current.name}」に上書きしました。`);
  };
  const branchHere = async (name: string) => {
    const parent =
      slots.find((slot) => slot.id === currentSlotId) ??
      (await saveAs(`${String(year)}年までのゲーム`));
    if (currentSlotId !== null) await overwrite();
    const branched: Session = { ...session, choices: branchChoices(choices, year) };
    const slot = newSlot(branched, {
      id: newId(),
      name,
      savedAt: now(),
      dataVersion: DATA_VERSION,
      parent: { id: parent.id, branchYear: year },
    });
    await store(
      slot,
      `「${parent.name}」から${String(year)}年で分岐した「${name}」を作り、そちらを遊んでいます。`,
    );
    setSession(branched);
    setCurrentSlotId(slot.id);
  };
  const resolveCandidate = (id: string): Resolved => {
    if (id === CURRENT_ID) return simulated;
    const cached = slotRecords.current.get(id);
    if (cached !== undefined) return cached;
    const slot = slots.find((s) => s.id === id);
    const problem =
      slot === undefined ? "セーブが見つかりません" : slotCompatibility(slot, DATA_VERSION);
    const resolved: Resolved =
      slot === undefined || problem !== null
        ? { records: null, error: problem ?? "セーブが見つかりません" }
        : simulate(sessionOf(slot), world);
    slotRecords.current.set(id, resolved);
    return resolved;
  };
  const openCompare = () => {
    withPlaces(
      slots.map((slot) => slot.save.initial.homePlace),
      () => {
        setView("compare");
      },
    );
  };
  const candidates: CompareCandidate[] = [
    { id: CURRENT_ID, label: "いま遊んでいるゲーム", detail: describeSession(initial) },
    ...slots.map((slot) => ({
      id: slot.id,
      label:
        slot.branchYear === undefined
          ? slot.name
          : `${slot.name}（${String(slot.branchYear)}年で分岐）`,
      detail: describeSession(slot.save.initial),
    })),
  ];

  const header = (
    <header className="top">
      <h1>時の街（仮称）</h1>
      <p className="small muted">
        開発中（第3段階：舞台を全国の{HOME_PLACES.length}の市・区・町から選べる）。
        {describeSession(initial)}
        。エンジン版 {ENGINE_VERSION}
      </p>
      <fieldset className="controls" disabled={loading}>
        <label>
          暮らす街
          <select
            value={initial.homePlace}
            onChange={(e) => {
              const homePlace = e.target.value;
              withPlaces([homePlace], () => {
                restart({ ...initial, homePlace }, seed);
              });
            }}
          >
            {HOME_PLACE_GROUPS.map(({ label, places }) => (
              <optgroup key={label} label={label}>
                {places.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label>
          生まれた年
          <select
            value={birthYear}
            onChange={(e) => {
              restart(withBirthYear(initial, Number(e.target.value)), seed);
            }}
          >
            {BIRTH_YEARS.map((y) => (
              <option key={y} value={y}>
                {y}年
              </option>
            ))}
          </select>
        </label>
        {starts.length > 1 && (
          <label>
            始まりの年
            <select
              value={playFromYear}
              onChange={(e) => {
                restart(withBirthYear(initial, birthYear, Number(e.target.value)), seed);
              }}
            >
              {starts.map((start) => (
                <option key={start.year} value={start.year}>
                  {start.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          シード
          <input
            type="number"
            min={0}
            value={seed}
            onChange={(e) => {
              restart(initial, Math.max(0, Math.floor(Number(e.target.value))));
            }}
          />
        </label>
        <button
          type="button"
          onClick={() => {
            restart(initial, seed);
          }}
        >
          最初からやり直す
        </button>
        <button
          type="button"
          className={view === "compare" ? "selected" : ""}
          onClick={() => {
            if (view === "compare") setView("play");
            else openCompare();
          }}
        >
          {view === "compare" ? "ゲームに戻る" : "分岐の比較"}
        </button>
      </fieldset>
      {loading && (
        <p className="small" role="status">
          街のデータを読み込んでいます…
        </p>
      )}
      {loadProblem !== null && (
        <p className="small negative" role="alert">
          {loadProblem}
        </p>
      )}
    </header>
  );

  if (simulated.error !== null) {
    return (
      <main className="app">
        {header}
        <p className="negative">計算できませんでした：{simulated.error}</p>
      </main>
    );
  }

  const records = simulated.records;
  const record = records.find((r) => r.year === year) ?? records[records.length - 1];
  if (record === undefined) return <main className="app">{header}</main>;
  const protagonist = record.state.protagonist;
  // ズームインの見積もりは、その年の初めの状態（前の年を処理し終えた状態）で行う
  const previousState: GameState | undefined = records.find(
    (r) => r.year === record.year - 1,
  )?.state;
  const startState: GameState = previousState ?? createInitialState(initial);
  const choice = choices.find((c) => c.year === record.year);
  // 始まりの年より前は、統計から自動で決めた年なので見るだけにする（P11）
  const locked = record.year < playFromYear;
  const lockedNotice = locked && <LockedNotice playFromYear={playFromYear} onYear={setYear} />;
  const working = protagonist.stage === "working";
  const canSearchJob = working || protagonist.stage === "unemployed";
  const pendingEvents = record.log.events.filter(
    (event) => !locked && event.appliedOption !== null && event.response === null,
  ).length;

  const panels: Record<TabId, React.ReactNode> = {
    life: (
      <>
        {lockedNotice}
        <StatusPanel protagonist={protagonist} year={record.year} homePlace={initial.homePlace} />
        <EraNotice protagonist={protagonist} year={record.year} />
        {(protagonist.deathYear !== null || record.year === initial.endYear) && (
          <LifeSummaryPanel
            ctx={ctx}
            records={records}
            year={record.year}
            placeName={placeName}
            onYear={setYear}
          />
        )}
        <EventPanel
          events={record.log.events}
          homePlace={initial.homePlace}
          year={record.year}
          cards={cards}
          locked={locked}
          onRespond={(eventId, optionId) => {
            setChoices(setEventResponse(choices, record.year, eventId, optionId));
          }}
        />
        {record.log.allocation !== null && !locked && (
          <AllocationEditor
            allocation={record.log.allocation}
            isPlayerChoice={record.log.allocationSource === "player"}
            onApply={(allocation) => {
              setChoices(setAllocation(choices, record.year, allocation));
            }}
            onReset={() => {
              setChoices(setAllocation(choices, record.year, undefined));
            }}
          />
        )}
      </>
    ),
    money: (
      <>
        <MoneyPanel money={protagonist.money} />
        <ComparisonPanel comparisons={record.log.comparisons} />
      </>
    ),
    zoom: locked ? (
      lockedNotice
    ) : (
      <>
        {!canSearchJob && (
          <p className="panel small muted">
            この年は仕事を探したり家を買ったりできません（働いている年・失業中の年だけ）。
          </p>
        )}
        {canSearchJob && (
          <JobPanel
            ctx={ctx}
            state={startState}
            year={record.year}
            chosen={choice?.jobApplication}
            result={protagonist.jobApplication}
            canChoose={choice?.businessMove === undefined}
            onApply={(application) => {
              setChoices(setJobApplication(choices, record.year, application));
            }}
            onCancel={() => {
              setChoices(setJobApplication(choices, record.year, undefined));
            }}
          />
        )}
        {working && (
          <HousePurchasePanel
            key={`${String(record.year)}-${suggestedPlace ?? initial.homePlace}`}
            ctx={ctx}
            state={startState}
            year={record.year}
            chosen={choice?.housePurchase}
            canChoose={startState.protagonist.home === null && choice?.businessMove === undefined}
            suggestedPlace={suggestedPlace}
            onBuy={(purchase) => {
              setChoices(setHousePurchase(choices, record.year, purchase));
            }}
            onCancel={() => {
              setChoices(setHousePurchase(choices, record.year, undefined));
            }}
          />
        )}
      </>
    ),
    influence: locked ? (
      lockedNotice
    ) : (
      <InfluencePanel
        key={record.year}
        ctx={ctx}
        start={startState}
        record={record}
        records={records}
        choice={choice}
        placeName={placeName}
        onAction={(action) => {
          setChoices(setTownAction(choices, record.year, action));
        }}
        onBusiness={(move) => {
          const next = setBusinessMove(choices, record.year, move);
          const result = simulate({ ...session, choices: next }, world);
          if (result.error !== null) return result.error;
          setChoices(next);
          return null;
        }}
      />
    ),
    timeline: (
      <YearLogList
        records={records}
        cards={cards}
        homePlace={initial.homePlace}
        selectedYear={record.year}
        onSelect={setYear}
      />
    ),
    cards: (
      <FactCardsPanel
        cards={world.eventCards}
        year={record.year}
        sources={SOURCE_BY_ID}
        homePlace={initial.homePlace}
      />
    ),
    news: (
      <OverseasNewsPanel
        year={record.year}
        state={record.state}
        previous={previousState}
        records={records}
        cards={world.eventCards}
        rules={SPILLOVER_RULES}
        leadLags={LEAD_LAGS}
        meta={indicatorMeta}
      />
    ),
    indicators: (
      <>
        <TownWorkPanel ctx={ctx} state={record.state} year={record.year} />
        <TownIndustryPanel
          homePlace={initial.homePlace}
          year={record.year}
          cards={world.eventCards}
          meta={indicatorMeta}
          sources={SOURCE_BY_ID}
        />
        <IndicatorsPanel
          year={record.year}
          placeName={placeName}
          region={record.state.region.indicators}
          regionBase={record.state.region.base}
          japan={record.state.countries.JP.indicators}
          us={record.state.countries.US.indicators}
          others={record.state.countries}
          world={record.state.world.indicators}
          meta={indicatorMeta}
        />
      </>
    ),
    world: (
      <WorldSettingsPanel
        initial={initial}
        scenarios={world.scenarios ?? []}
        branchPoints={world.branchPoints ?? []}
        spilloverRules={world.spilloverRules ?? []}
        cards={cards}
        onApply={(next) => {
          const result = simulate({ ...session, initial: next }, world);
          if (result.error !== null) return result.error;
          setSession({ ...session, initial: next });
          return null;
        }}
      />
    ),
    saves: (
      <SavesPanel
        slots={slots}
        currentSlotId={currentSlotId}
        year={record.year}
        available={available}
        status={saveStatus}
        compatibility={(slot) => slotCompatibility(slot, DATA_VERSION)}
        onSave={() => {
          void overwrite();
        }}
        onSaveAs={(name) => {
          void saveAs(name);
        }}
        onBranch={(name) => {
          void branchHere(name);
        }}
        onLoad={(slot) => {
          const loaded = sessionOf(slot);
          withPlaces([loaded.initial.homePlace], () => {
            setSession(loaded);
            setCurrentSlotId(slot.id);
            setYear(slot.branchYear ?? firstShownYear(loaded.initial));
            setSaveStatus(`「${slot.name}」を読み込みました。`);
          });
        }}
        onDelete={(slot) => {
          if (
            !window.confirm(`セーブ「${slot.name}」を削除します。元に戻せません。よろしいですか？`)
          ) {
            return;
          }
          deleteSlot(slot.id)
            .then(async () => {
              slotRecords.current.delete(slot.id);
              if (slot.id === currentSlotId) setCurrentSlotId(null);
              await reloadSlots();
              setSaveStatus(`「${slot.name}」を削除しました。`);
            })
            .catch((error: unknown) => {
              setSaveStatus(`削除できませんでした：${String(error)}`);
            });
        }}
        onCompare={(slot) => {
          setCompareWith({ a: slot.parentId ?? CURRENT_ID, b: slot.id });
          openCompare();
        }}
      />
    ),
    info: (
      <>
        <RulesPanel />
        <CreditsPanel sources={SOURCES} />
      </>
    ),
  };

  if (view === "compare") {
    return (
      <main className="app">
        {header}
        <ComparePanel
          key={`${compareWith.a ?? ""}-${compareWith.b ?? ""}`}
          candidates={candidates}
          initialA={compareWith.a}
          initialB={compareWith.b}
          meta={indicatorMeta}
          resolve={resolveCandidate}
        />
      </main>
    );
  }

  return (
    <main className="app app-map">
      {header}
      <nav className="year-nav">
        <span className="view-switch">
          {(
            [
              ["map", "地図"],
              ["town", "街並み"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={scene === id}
              onClick={() => {
                setScene(id);
              }}
            >
              {label}
            </button>
          ))}
        </span>
        <button
          type="button"
          disabled={year <= initial.startYear}
          onClick={() => {
            setYear(year - 1);
          }}
        >
          ← 前の年
        </button>
        <strong>
          {record.year}年{protagonist.age !== null && `（主人公 ${String(protagonist.age)}歳）`}
          {protagonist.stage === "deceased" &&
            `（主人公が亡くなって${String(record.year - (protagonist.deathYear ?? record.year))}年）`}
        </strong>
        <input
          type="range"
          aria-label="年"
          min={initial.startYear}
          max={MVP_LIMITS.endYearMax}
          value={record.year}
          onChange={(e) => {
            setYear(Number(e.target.value));
          }}
        />
        <button
          type="button"
          disabled={year >= MVP_LIMITS.endYearMax}
          onClick={() => {
            setYear(year + 1);
          }}
        >
          次の年へ →
        </button>
        <span className="small muted">
          {initial.startYear}〜{MVP_LIMITS.endYearMax}年の{records.length}年を計算済み
        </span>
      </nav>

      <div className="layout">
        {scene === "town" ? (
          <TownView
            ctx={ctx}
            records={records}
            year={record.year}
            protagonist={protagonist}
            cards={world.eventCards}
            meta={indicatorMeta}
            placeName={placeName}
            lastYear={MVP_LIMITS.endYearMax}
            onYear={setYear}
          />
        ) : (
          <MapView
            ctx={ctx}
            basemap={BASEMAP}
            year={record.year}
            state={record.state}
            protagonist={protagonist}
            cards={world.eventCards}
            onEstimateHouse={(place) => {
              setSuggestedPlace(place);
              setTab("zoom");
            }}
          />
        )}
        <aside className="side">
          <div className="tabs" role="tablist">
            {(Object.keys(TABS) as TabId[]).map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={tab === id ? "active" : ""}
                onClick={() => {
                  setTab(id);
                }}
              >
                {TABS[id]}
                {id === "life" && pendingEvents > 0 && <span className="pip">{pendingEvents}</span>}
              </button>
            ))}
          </div>
          <div className="tab-body" role="tabpanel">
            {panels[tab]}
          </div>
        </aside>
      </div>
    </main>
  );
}

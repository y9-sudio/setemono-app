import {
  createInitialState,
  ENGINE_VERSION,
  runSimulation,
  type GameState,
  type SimulationContext,
  type YearRecord,
} from "@toki/engine";
import {
  MVP_LIMITS,
  type EventCard,
  type IndicatorSeries,
  type InitialConditions,
  type SourceRecord,
  type TurnChoice,
} from "@toki/schema";
import { useMemo, useState } from "react";
import { loadBasemap, loadSpilloverRules } from "./data/geoData";
import { loadSources, loadWorldData } from "./data/worldData";
import {
  setAllocation,
  setEventResponse,
  setHousePurchase,
  setJobApplication,
} from "./game/choices";
import { ComparisonPanel } from "./views/dashboard/ComparisonPanel";
import { IndicatorsPanel } from "./views/dashboard/IndicatorsPanel";
import { CreditsPanel, RulesPanel } from "./views/dashboard/InfoPanels";
import { MoneyPanel } from "./views/dashboard/MoneyPanel";
import { StatusPanel } from "./views/dashboard/StatusPanel";
import { MapView } from "./views/map/MapView";
import { OverseasNewsPanel } from "./views/news/OverseasNewsPanel";
import { FactCardsPanel } from "./views/timeline/FactCardsPanel";
import { YearLogList } from "./views/timeline/YearLogList";
import { AllocationEditor } from "./views/turn/AllocationEditor";
import { EventPanel } from "./views/turn/EventPanel";
import { HousePurchasePanel } from "./views/zoom/HousePurchasePanel";
import { JobPanel } from "./views/zoom/JobPanel";

const WORLD = loadWorldData();
const SOURCES = loadSources();
const SOURCE_BY_ID: ReadonlyMap<string, SourceRecord> = new Map(SOURCES.map((s) => [s.id, s]));
const BASEMAP = loadBasemap();
const SPILLOVER_RULES = loadSpilloverRules();
const CARDS: ReadonlyMap<string, EventCard> = new Map(
  WORLD.eventCards.map((card) => [card.id, card]),
);
const INDICATOR_META: ReadonlyMap<string, IndicatorSeries> = new Map(
  (WORLD.indicators ?? []).map((series) => [series.id, series]),
);
const DEFAULT_BIRTH_YEAR = 1980;
const HOME_PLACE = "JP-28214";
const HOME_PLACE_NAME = "宝塚市";

function initialConditions(birthYear: number): InitialConditions {
  return {
    mode: "historical",
    futureScenario: "standard",
    birthYear,
    homePlace: HOME_PLACE,
    startYear: MVP_LIMITS.startYear,
    endYear: MVP_LIMITS.endYearMax,
  };
}

/** 最初に表示する年（資源を配分できる15歳の年）。 */
function firstPlayableYear(birthYear: number): number {
  return birthYear + 15;
}

type Simulated =
  | { readonly records: YearRecord[]; readonly error: null }
  | { readonly records: null; readonly error: string };

function simulate(birthYear: number, seed: number, choices: readonly TurnChoice[]): Simulated {
  try {
    return {
      records: runSimulation({ initial: initialConditions(birthYear), seed, choices }, WORLD),
      error: null,
    };
  } catch (error) {
    return { records: null, error: error instanceof Error ? error.message : String(error) };
  }
}

const BIRTH_YEARS = Array.from(
  { length: MVP_LIMITS.birthYearMax - MVP_LIMITS.birthYearMin + 1 },
  (_, i) => MVP_LIMITS.birthYearMin + i,
);

const TABS = {
  life: "主人公",
  money: "お金",
  zoom: "ズームイン",
  timeline: "年表",
  cards: "事実カード",
  news: "海外ニュース",
  indicators: "指標",
  info: "決まり・出典",
} as const;
type TabId = keyof typeof TABS;

export function App() {
  const [birthYear, setBirthYear] = useState(DEFAULT_BIRTH_YEAR);
  const [seed, setSeed] = useState(1);
  const [choices, setChoices] = useState<TurnChoice[]>([]);
  const [year, setYear] = useState(firstPlayableYear(DEFAULT_BIRTH_YEAR));
  const [tab, setTab] = useState<TabId>("life");
  const [suggestedPlace, setSuggestedPlace] = useState<string | undefined>(undefined);
  const simulated = useMemo(() => simulate(birthYear, seed, choices), [birthYear, seed, choices]);
  const ctx: SimulationContext = useMemo(
    () => ({ initial: initialConditions(birthYear), seed, data: WORLD, lifeEventRules: [] }),
    [birthYear, seed],
  );

  const restart = (nextBirthYear: number, nextSeed: number) => {
    setBirthYear(nextBirthYear);
    setSeed(nextSeed);
    setChoices([]);
    setYear(firstPlayableYear(nextBirthYear));
  };

  const header = (
    <header className="top">
      <h1>時の街（仮称）</h1>
      <p className="small muted">
        開発中（P6：地図ビュー）。舞台：兵庫県宝塚市。史実モード・未来は標準シナリオ。エンジン版{" "}
        {ENGINE_VERSION}
      </p>
      <div className="controls">
        <label>
          生まれた年
          <select
            value={birthYear}
            onChange={(e) => {
              restart(Number(e.target.value), seed);
            }}
          >
            {BIRTH_YEARS.map((y) => (
              <option key={y} value={y}>
                {y}年
              </option>
            ))}
          </select>
        </label>
        <label>
          シード
          <input
            type="number"
            min={0}
            value={seed}
            onChange={(e) => {
              restart(birthYear, Math.max(0, Math.floor(Number(e.target.value))));
            }}
          />
        </label>
        <button
          type="button"
          onClick={() => {
            restart(birthYear, seed);
          }}
        >
          最初からやり直す
        </button>
      </div>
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
  const startState: GameState = previousState ?? createInitialState(initialConditions(birthYear));
  const choice = choices.find((c) => c.year === record.year);
  const working = protagonist.stage === "working";
  const canSearchJob = working || protagonist.stage === "unemployed";
  const pendingEvents = record.log.events.filter(
    (event) => event.appliedOption !== null && event.response === null,
  ).length;

  const panels: Record<TabId, React.ReactNode> = {
    life: (
      <>
        <StatusPanel protagonist={protagonist} year={record.year} />
        <EventPanel
          events={record.log.events}
          cards={CARDS}
          onRespond={(eventId, optionId) => {
            setChoices(setEventResponse(choices, record.year, eventId, optionId));
          }}
        />
        {record.log.allocation !== null && (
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
    zoom: (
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
            canChoose={canSearchJob}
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
            key={`${String(record.year)}-${suggestedPlace ?? ""}`}
            ctx={ctx}
            state={startState}
            year={record.year}
            chosen={choice?.housePurchase}
            canChoose={startState.protagonist.home === null}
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
    timeline: (
      <YearLogList records={records} cards={CARDS} selectedYear={record.year} onSelect={setYear} />
    ),
    cards: <FactCardsPanel cards={WORLD.eventCards} year={record.year} sources={SOURCE_BY_ID} />,
    news: (
      <OverseasNewsPanel
        year={record.year}
        state={record.state}
        previous={previousState}
        records={records}
        cards={WORLD.eventCards}
        rules={SPILLOVER_RULES}
        meta={INDICATOR_META}
      />
    ),
    indicators: (
      <IndicatorsPanel
        year={record.year}
        placeName={HOME_PLACE_NAME}
        region={record.state.region.indicators}
        japan={record.state.countries.JP.indicators}
        us={record.state.countries.US.indicators}
        world={record.state.world.indicators}
        meta={INDICATOR_META}
      />
    ),
    info: (
      <>
        <RulesPanel />
        <CreditsPanel sources={SOURCES} />
      </>
    ),
  };

  return (
    <main className="app app-map">
      {header}
      <nav className="year-nav">
        <button
          type="button"
          disabled={year <= MVP_LIMITS.startYear}
          onClick={() => {
            setYear(year - 1);
          }}
        >
          ← 前の年
        </button>
        <strong>
          {record.year}年{protagonist.age !== null && `（主人公 ${String(protagonist.age)}歳）`}
        </strong>
        <input
          type="range"
          aria-label="年"
          min={MVP_LIMITS.startYear}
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
          {MVP_LIMITS.startYear}〜{MVP_LIMITS.endYearMax}年の{records.length}年を計算済み
        </span>
      </nav>

      <div className="layout">
        <MapView
          ctx={ctx}
          basemap={BASEMAP}
          year={record.year}
          protagonist={protagonist}
          cards={WORLD.eventCards}
          onEstimateHouse={(place) => {
            setSuggestedPlace(place);
            setTab("zoom");
          }}
        />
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

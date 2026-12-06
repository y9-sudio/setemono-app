import { ENGINE_VERSION, runSimulation, type YearRecord } from "@toki/engine";
import { MVP_LIMITS, type EventCard, type InitialConditions, type TurnChoice } from "@toki/schema";
import { useMemo, useState } from "react";
import { loadSources, loadWorldData } from "./data/worldData";
import { setAllocation, setEventResponse } from "./game/choices";
import { ComparisonPanel } from "./views/dashboard/ComparisonPanel";
import { CreditsPanel, RulesPanel } from "./views/dashboard/InfoPanels";
import { MoneyPanel } from "./views/dashboard/MoneyPanel";
import { StatusPanel } from "./views/dashboard/StatusPanel";
import { YearLogList } from "./views/timeline/YearLogList";
import { AllocationEditor } from "./views/turn/AllocationEditor";
import { EventPanel } from "./views/turn/EventPanel";

const WORLD = loadWorldData();
const SOURCES = loadSources();
const CARDS: ReadonlyMap<string, EventCard> = new Map(
  WORLD.eventCards.map((card) => [card.id, card]),
);
const DEFAULT_BIRTH_YEAR = 1980;

function initialConditions(birthYear: number): InitialConditions {
  return {
    mode: "historical",
    futureScenario: "standard",
    birthYear,
    homePlace: "JP-28214",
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

export function App() {
  const [birthYear, setBirthYear] = useState(DEFAULT_BIRTH_YEAR);
  const [seed, setSeed] = useState(1);
  const [choices, setChoices] = useState<TurnChoice[]>([]);
  const [year, setYear] = useState(firstPlayableYear(DEFAULT_BIRTH_YEAR));
  const simulated = useMemo(() => simulate(birthYear, seed, choices), [birthYear, seed, choices]);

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
        開発中（P4：人生モデル。画面は最小限）。舞台：兵庫県宝塚市。史実モード・未来は標準シナリオ。エンジン版{" "}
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

  return (
    <main className="app">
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
          {record.year}年（{MVP_LIMITS.startYear}〜{MVP_LIMITS.endYearMax}年の{records.length}
          年を計算済み）
        </strong>
        <button
          type="button"
          disabled={year >= MVP_LIMITS.endYearMax}
          onClick={() => {
            setYear(year + 1);
          }}
        >
          次の年へ →
        </button>
        <button
          type="button"
          onClick={() => {
            setYear(MVP_LIMITS.endYearMax);
          }}
        >
          {MVP_LIMITS.endYearMax}年まで進む
        </button>
      </nav>

      <div className="grid">
        <div>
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
        </div>
        <div>
          <MoneyPanel money={protagonist.money} />
          <ComparisonPanel comparisons={record.log.comparisons} />
          <YearLogList
            records={records}
            cards={CARDS}
            selectedYear={record.year}
            onSelect={setYear}
          />
        </div>
      </div>
      <RulesPanel />
      <CreditsPanel sources={SOURCES} />
    </main>
  );
}

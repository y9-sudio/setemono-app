import type { DataKind, InitialConditions } from "@toki/schema";
import { EMPTY_PENSION_RECORD } from "../rules/payroll";
import { LIFE_PARAMS } from "../life/params";
import type { ProtagonistState } from "../life/types";
import type { Country } from "../macro/model";
import type { OtherCountry } from "../macro/others";
import { NO_OFFSETS, type InfluenceOffsets } from "../region/influence";

export type { ProtagonistState } from "../life/types";

/**
 * 指標の1年分の値。単位は指標の定義（IndicatorSeries.unit）に従う。
 * kind で史実・予測・改変などを区別する（ルール2）。
 */
export interface IndicatorValue {
  readonly value: number;
  readonly kind: DataKind;
}

/** 指標の値（指標ID → 値）。その年に値のない指標は入れない（推測で埋めない。ルール1）。 */
export type IndicatorValues = Readonly<Record<string, IndicatorValue>>;

/** 世界・国の層の状態。 */
export interface LayerState {
  readonly indicators: IndicatorValues;
}

/** 地域・街区の状態。 */
export interface RegionState extends LayerState {
  readonly place: string;
  /** 史実からのずれ度（D8）。0 ＝ 史実（推計）のまま、100 ＝ 動かせる上限いっぱい */
  readonly deviation: number;
  /** 指標ごとのずれ（人口・小売・地価は %、年齢の割合はポイント） */
  readonly offsets: InfluenceOffsets;
  /** 主人公の影響で変わった指標の、もとの値（史実・推計） */
  readonly base: IndicatorValues;
}

/**
 * ゲームの状態。year は「最後に処理し終えた年」。
 * 状態は変更せず、毎年あたらしいオブジェクトを作る（参照の共有はよいが、書き換えはしない）。
 * JSON にそのまま書き出せる値だけを持つ。
 */
export interface GameState {
  readonly year: number;
  readonly world: LayerState;
  /** 国の層。中国・韓国・ドイツ（P19）は、出来事の影響だけが輸出を通して日本に届く（P20） */
  readonly countries: Readonly<Record<Country | OtherCountry, LayerState>>;
  readonly region: RegionState;
  readonly protagonist: ProtagonistState;
}

/** シミュレーション開始前の状態（year = startYear - 1）。 */
export function createInitialState(initial: InitialConditions): GameState {
  return {
    year: initial.startYear - 1,
    world: { indicators: {} },
    countries: {
      JP: { indicators: {} },
      US: { indicators: {} },
      CN: { indicators: {} },
      KR: { indicators: {} },
      DE: { indicators: {} },
    },
    region: {
      place: initial.homePlace,
      indicators: {},
      deviation: 0,
      offsets: NO_OFFSETS,
      base: {},
    },
    protagonist: createUnbornProtagonist(initial.birthYear),
  };
}

/** 生まれる前の主人公（能力は生まれたときの値）。 */
export function createUnbornProtagonist(birthYear: number): ProtagonistState {
  return {
    birthYear,
    allocation: null,
    age: null,
    deathYear: null,
    stage: "unborn",
    path: "undecided",
    education: "none",
    abilities: { ...LIFE_PARAMS.initial },
    family: { married: false, marriedYear: null, childBirthYears: [] },
    housing: "with_parents",
    position: "resident",
    mayorSince: null,
    business: null,
    townAction: "none",
    savings: 0,
    housingFund: 0,
    home: null,
    loan: null,
    job: null,
    jobApplication: null,
    pension: EMPTY_PENSION_RECORD,
    incomeRecord: null,
    money: null,
  };
}

/** その年に主人公が生まれているか（生まれた年を含む）。 */
export function isBorn(state: GameState, year: number): boolean {
  return year >= state.protagonist.birthYear;
}

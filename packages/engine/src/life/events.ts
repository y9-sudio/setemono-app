import type { Allocation, LifeCategory } from "@toki/schema";
import type { LifeEventRule } from "../core/context";
import type { GameState } from "../core/state";
import { residenceOf, unemploymentIn } from "../region/labour";
import { isInHomeTown, isSpecialWard } from "../region/place";
import { deathProbability } from "./mortality";
import { LIFE_PARAMS } from "./params";
import {
  drawHighSchool,
  drawUniversity,
  isHighSchoolChoiceYear,
  playFromYearOf,
  schoolNamesIn,
} from "./schools";

/**
 * 人生の節目（割り込みイベント）の規則（手順4）。起きる確率はゲームの決まり（params.ts）で、
 * 失業だけはその年の完全失業率（統計）と、住む街・業種による違い（P21）をもとにする。選択肢のある節目は、回答がなければ既定の選び方をする。
 * 確率は前の年を終えた主人公の状態（年齢はその年の満年齢）から計算する。
 */

export const LIFE_EVENT_IDS = {
  highSchool: "life-high-school",
  careerPath: "life-career-path",
  marriage: "life-marriage",
  childBirth: "life-child-birth",
  jobLoss: "life-job-loss",
  illness: "life-illness",
  neighborhoodRole: "life-neighborhood-role",
  councilElection: "life-council-election",
  mayorElection: "life-mayor-election",
  mayorReelection: "life-mayor-reelection",
  death: "life-death",
} as const;

export const LIFE_EVENT_LABELS_JA: Readonly<
  Record<string, { title: string; options: Readonly<Record<string, string>> }>
> = {
  [LIFE_EVENT_IDS.highSchool]: {
    title: "進路を決める（15歳）",
    options: { high_school: "高校などに進む", work: "就職する" },
  },
  [LIFE_EVENT_IDS.careerPath]: {
    title: "進路を決める（18歳）",
    options: { university: "大学を受験する", work: "就職する" },
  },
  [LIFE_EVENT_IDS.marriage]: {
    title: "結婚の機会",
    options: { marry: "結婚する", decline: "今はしない" },
  },
  [LIFE_EVENT_IDS.childBirth]: {
    title: "子どもを持つか考える",
    options: { have: "子どもを持つ", wait: "今は持たない" },
  },
  [LIFE_EVENT_IDS.jobLoss]: { title: "失業（商売をしている人は廃業）", options: {} },
  [LIFE_EVENT_IDS.illness]: {
    title: "病気",
    options: { treat: "治療する（お金がかかる）", rest: "仕事を休んで養生する（収入が減る）" },
  },
  [LIFE_EVENT_IDS.neighborhoodRole]: {
    title: "自治会の役員を頼まれる",
    options: { accept: "引き受ける", decline: "断る" },
  },
  [LIFE_EVENT_IDS.councilElection]: {
    title: "市議会議員選挙に出ないかと誘われる",
    options: { run: "立候補する", not_run: "立候補しない" },
  },
  [LIFE_EVENT_IDS.mayorElection]: {
    title: "市長選挙に出ないかと誘われる",
    options: { run: "立候補する", not_run: "立候補しない" },
  },
  [LIFE_EVENT_IDS.mayorReelection]: {
    title: "市長の任期が終わる",
    options: { run: "もう一度立候補する", retire: "市長をやめる" },
  },
  [LIFE_EVENT_IDS.death]: { title: "この年の終わりに、人生の幕を閉じる", options: {} },
};

/** 節目の選択肢の文字。旧い学校制度の時代の進路は、その時代の言い方にする（P11）。 */
export function eventOptionLabel(eventId: string, optionId: string, year: number): string {
  if (schoolNamesIn(year).oldSystem) {
    if (eventId === LIFE_EVENT_IDS.highSchool && optionId === "high_school") {
      return "中等学校（旧制）に進む";
    }
    if (eventId === LIFE_EVENT_IDS.careerPath && optionId === "university") {
      return "高等教育（旧制の専門学校・大学など）を受験する";
    }
  }
  return LIFE_EVENT_LABELS_JA[eventId]?.options[optionId] ?? optionId;
}

function ageIn(state: GameState, year: number): number {
  return year - state.protagonist.birthYear;
}

/** ある分類への努力（0〜1）：時間と体力の配分の加重平均。配分のない年は 0。 */
export function effort(allocation: Allocation | null, category: LifeCategory): number {
  if (allocation === null) return 0;
  const { timeWeight } = LIFE_PARAMS.growth;
  return (
    (timeWeight * allocation.time[category] + (1 - timeWeight) * allocation.stamina[category]) / 100
  );
}

function familyFactor(state: GameState): number {
  const { familyEffortLow, familyEffortSlope } = LIFE_PARAMS.events;
  return familyEffortLow + familyEffortSlope * effort(state.protagonist.allocation, "family");
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function isWorkingAge(state: GameState, year: number): boolean {
  const stage = state.protagonist.stage;
  return (
    (stage === "working" || stage === "unemployed") &&
    ageIn(state, year) < LIFE_PARAMS.stages.retirementAge
  );
}

function isCivicAge(state: GameState, year: number): boolean {
  const age = ageIn(state, year);
  return age >= LIFE_PARAMS.events.civicMinAge && age <= LIFE_PARAMS.events.civicMaxAge;
}

/** 15歳の進路（P11）。高校進学率が9割に届かない時代だけ。回答がなければ、その時代の進学の割合で決まる。 */
const highSchool: LifeEventRule = {
  id: LIFE_EVENT_IDS.highSchool,
  optionIds: ["high_school", "work"],
  probability: (state, year, ctx) =>
    ageIn(state, year) === LIFE_PARAMS.stages.highSchoolAge &&
    state.protagonist.path === "undecided" &&
    isHighSchoolChoiceYear(ctx, year)
      ? 1
      : 0,
  defaultOption: (state, year, ctx) =>
    drawHighSchool(ctx, state.protagonist.birthYear, year) ? "high_school" : "work",
};

const careerPath: LifeEventRule = {
  id: LIFE_EVENT_IDS.careerPath,
  optionIds: ["university", "work"],
  probability: (state, year) =>
    ageIn(state, year) === LIFE_PARAMS.stages.decisionAge && state.protagonist.path === "undecided"
      ? 1
      : 0,
  defaultOption: (state, year, ctx) => {
    // 始まりの年より前は、同じ年代に生まれた人が実際に進んだ割合で決める（P11）
    const goes =
      year < playFromYearOf(ctx.initial)
        ? drawUniversity(ctx, state.protagonist.birthYear, year)
        : state.protagonist.abilities.study >= LIFE_PARAMS.events.universityDefaultStudy;
    return goes ? "university" : "work";
  },
};

const marriage: LifeEventRule = {
  id: LIFE_EVENT_IDS.marriage,
  optionIds: ["marry", "decline"],
  probability: (state, year) => {
    if (state.protagonist.family.married) return 0;
    const age = ageIn(state, year);
    const band = LIFE_PARAMS.events.marriageBase.find((b) => age >= b.fromAge && age <= b.toAge);
    return band === undefined ? 0 : clamp01(band.probability * familyFactor(state));
  },
  defaultOption: () => "marry",
};

const childBirth: LifeEventRule = {
  id: LIFE_EVENT_IDS.childBirth,
  optionIds: ["have", "wait"],
  probability: (state, year) => {
    const { family } = state.protagonist;
    const age = ageIn(state, year);
    const { childFromAge, childToAge, childBase } = LIFE_PARAMS.events;
    if (!family.married || family.childBirthYears.length >= LIFE_PARAMS.household.maxChildren)
      return 0;
    if (age < childFromAge || age > childToAge) return 0;
    return clamp01(childBase * familyFactor(state));
  },
  defaultOption: () => "have",
};

const jobLoss: LifeEventRule = {
  id: LIFE_EVENT_IDS.jobLoss,
  probability: (state, year, ctx) => {
    if (!isWorkingAge(state, year) || state.protagonist.stage !== "working") return 0;
    const { protagonist } = state;
    const place = residenceOf(ctx, protagonist);
    const rate = unemploymentIn(ctx, place, year, protagonist.job?.industry);
    if (rate === undefined) return 0;
    const { jobLossSkillHigh, jobLossSkillSlope } = LIFE_PARAMS.events;
    return clamp01(
      (rate.value / 100) *
        (jobLossSkillHigh - (jobLossSkillSlope * state.protagonist.abilities.work) / 100),
    );
  },
};

const illness: LifeEventRule = {
  id: LIFE_EVENT_IDS.illness,
  optionIds: ["treat", "rest"],
  probability: (state, year) => {
    const age = ageIn(state, year);
    if (age < LIFE_PARAMS.stages.highSchoolAge) return 0;
    const e = LIFE_PARAMS.events;
    return clamp01(
      e.illnessBase +
        Math.max(0, e.illnessHealthThreshold - state.protagonist.abilities.health) /
          e.illnessHealthDivisor +
        Math.max(0, age - e.illnessAgeFrom) * e.illnessAgePerYear,
    );
  },
  defaultOption: () => "treat",
};

const neighborhoodRole: LifeEventRule = {
  id: LIFE_EVENT_IDS.neighborhoodRole,
  optionIds: ["accept", "decline"],
  probability: (state, year) =>
    state.protagonist.position === "resident" &&
    isCivicAge(state, year) &&
    state.protagonist.abilities.influence >= LIFE_PARAMS.events.neighborhoodRoleInfluence
      ? LIFE_PARAMS.events.neighborhoodRoleProbability
      : 0,
  defaultOption: () => "accept",
};

/** その街で、議員と市長（町長）の選挙が始まる年。市町の生まれた年がわからない場所では起きない。 */
export function cityElectionsFrom(place: string): number {
  const { localAutonomyFrom, cityFoundedIn } = LIFE_PARAMS.events;
  return Math.max(localAutonomyFrom, cityFoundedIn[place] ?? Number.POSITIVE_INFINITY);
}

/** その年に、市長（町長・区長）を選挙で選ぶか。東京の特別区は、1952〜1974年は選挙がなかった（P16）。 */
export function electsMayor(place: string, year: number): boolean {
  const { from, to } = LIFE_PARAMS.events.wardMayorNotElected;
  if (isSpecialWard(place) && year >= from && year <= to) return false;
  return year >= cityElectionsFrom(place);
}

const councilElection: LifeEventRule = {
  id: LIFE_EVENT_IDS.councilElection,
  optionIds: ["run", "not_run"],
  probability: (state, year) =>
    year >= cityElectionsFrom(state.region.place) &&
    state.protagonist.position === "neighborhood_officer" &&
    isCivicAge(state, year) &&
    state.protagonist.abilities.influence >= LIFE_PARAMS.events.councilElectionInfluence
      ? LIFE_PARAMS.events.councilElectionProbability
      : 0,
  defaultOption: () => "not_run",
};

const mayorElection: LifeEventRule = {
  id: LIFE_EVENT_IDS.mayorElection,
  optionIds: ["run", "not_run"],
  probability: (state, year) => {
    const { position, home, abilities } = state.protagonist;
    const livesHere = home === null || isInHomeTown(home.purchase.place, state.region.place);
    return position === "city_councilor" &&
      electsMayor(state.region.place, year) &&
      livesHere &&
      isCivicAge(state, year) &&
      abilities.influence >= LIFE_PARAMS.events.mayorElectionInfluence
      ? LIFE_PARAMS.events.mayorElectionProbability
      : 0;
  },
  defaultOption: () => "not_run",
};

/** 市長の任期が終わる年か（当選した年から4年ごと）。 */
export function isMayorTermEnd(mayorSince: number | null, year: number): boolean {
  if (mayorSince === null || year <= mayorSince) return false;
  return (year - mayorSince) % LIFE_PARAMS.events.mayorTermYears === 0;
}

const mayorReelection: LifeEventRule = {
  id: LIFE_EVENT_IDS.mayorReelection,
  optionIds: ["run", "retire"],
  probability: (state, year) =>
    state.protagonist.position === "mayor" &&
    electsMayor(state.region.place, year) &&
    isCivicAge(state, year) &&
    isMayorTermEnd(state.protagonist.mayorSince, year)
      ? 1
      : 0,
  defaultOption: () => "run",
};

/** 寿命：65歳から、その年・その年齢の実際の死亡率をもとに判定する（mortality.ts）。選択肢はない。 */
const death: LifeEventRule = {
  id: LIFE_EVENT_IDS.death,
  probability: deathProbability,
};

/** 亡くなった後は、どの節目も起きない。 */
function whileAlive(rule: LifeEventRule): LifeEventRule {
  return {
    ...rule,
    probability: (state, year, ctx) =>
      state.protagonist.deathYear === null ? rule.probability(state, year, ctx) : 0,
  };
}

/** 人生モデルの節目の規則（標準）。 */
export const LIFE_EVENT_RULES: readonly LifeEventRule[] = [
  highSchool,
  careerPath,
  marriage,
  childBirth,
  jobLoss,
  illness,
  neighborhoodRole,
  councilElection,
  mayorElection,
  mayorReelection,
  death,
].map(whileAlive);

/** 大学に合格する確率（学力から。ゲームの決まり）。 */
export function universityPassProbability(study: number): number {
  const { universityPassOffset, universityPassRange } = LIFE_PARAMS.events;
  return clamp01((study - universityPassOffset) / universityPassRange);
}

/** 市議会議員選挙に当選する確率（影響力から。ゲームの決まり）。 */
export function councilWinProbability(influence: number): number {
  const { councilWinOffset, councilWinRange } = LIFE_PARAMS.events;
  return clamp01((influence - councilWinOffset) / councilWinRange);
}

/** 市長選挙に当選する確率（影響力から。ゲームの決まり）。現職の再選は当選しやすい。 */
export function mayorWinProbability(influence: number, incumbent: boolean): number {
  const e = LIFE_PARAMS.events;
  return incumbent
    ? clamp01((influence - e.mayorReelectionOffset) / e.mayorReelectionRange)
    : clamp01((influence - e.mayorWinOffset) / e.mayorWinRange);
}

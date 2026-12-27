import { LIFE_PARAMS, playFromYearOf } from "@toki/engine";
import { MVP_LIMITS, type InitialConditions } from "@toki/schema";

/**
 * 生まれた年と、選び始める年（P11。2026-12-27 承認）。
 * 1960年より前に生まれた人は、街と世界の計算を生まれた年から始め、どの年から選ぶかを決められる。
 * 1960年以後に生まれた人は、これまでどおり1960年から計算し、最初の年から選べる。
 */
export interface StartOption {
  /** 選び始める年 */
  readonly year: number;
  readonly label: string;
}

/** その年に生まれた人が選べる、始まりの年（1つだけなら選ぶ欄を出さない）。 */
export function startOptions(birthYear: number): StartOption[] {
  const { startYear, moneyFromYear } = MVP_LIMITS;
  if (birthYear >= startYear) return [{ year: startYear, label: `${String(startYear)}年から` }];
  const options: StartOption[] = [
    {
      year: birthYear,
      label:
        birthYear < moneyFromYear
          ? `生まれた年から（お金は${String(moneyFromYear)}年から）`
          : "生まれた年から",
    },
  ];
  if (birthYear < moneyFromYear) {
    options.push({ year: moneyFromYear, label: `${String(moneyFromYear)}年から` });
  }
  options.push({ year: startYear, label: `${String(startYear)}年から` });
  return options;
}

/** 生まれた年と始まりの年を入れた初期条件。ほかの設定（シナリオ・モードなど）は base のまま。 */
export function withBirthYear(
  base: InitialConditions,
  birthYear: number,
  playFromYear?: number,
): InitialConditions {
  const { playFromYear: _old, ...rest } = base;
  const startYear = Math.min(birthYear, MVP_LIMITS.startYear);
  return {
    ...rest,
    birthYear,
    startYear,
    ...(playFromYear === undefined || playFromYear <= startYear ? {} : { playFromYear }),
  };
}

/** 最初に表示する年：資源を配分できる15歳の年。始まりの年がそれより後なら、始まりの年。 */
export function firstShownYear(initial: InitialConditions): number {
  return Math.max(initial.birthYear + LIFE_PARAMS.stages.highSchoolAge, playFromYearOf(initial));
}

/** 戦争の時代か（日中戦争の始まった1937年から、終戦の1945年まで。どちらも事実カードがある）。 */
export function isWartime(year: number): boolean {
  return year >= 1937 && year <= 1945;
}

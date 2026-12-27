import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { CrossSectionTableSchema, type CrossSectionTable } from "./cross-section";
import { PlaceSeriesTableSchema, type PlaceSeriesTable } from "./place-series";
import { IndicatorSeriesSchema } from "./indicator-series";
import { InstitutionRuleTableSchema } from "./institution-rule";
import { SaveDataSchema } from "./save-data";
import { SpilloverRuleSchema } from "./spillover-rule";
import {
  allIn,
  testIndicatorSeries,
  testInstitutionRule,
  testSaveData,
  testSourceRef,
  testSpilloverRule,
} from "./test-fixtures";

function issuePaths(schema: z.ZodType, value: unknown): string[] {
  const result = schema.safeParse(value);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
}

describe("IndicatorSeriesSchema", () => {
  it("正しい系列は通る", () => {
    expect(IndicatorSeriesSchema.safeParse(testIndicatorSeries()).success).toBe(true);
  });

  it("fact の点を含むのに出典がない系列は弾かれる（ルール1）", () => {
    expect(issuePaths(IndicatorSeriesSchema, testIndicatorSeries({ sources: [] }))).toContain(
      "sources",
    );
  });

  it("年が昇順でない・重複している系列は弾かれる", () => {
    const points = [
      { year: 2020, value: 1, kind: "fact" as const },
      { year: 2020, value: 2, kind: "fact" as const },
    ];
    expect(issuePaths(IndicatorSeriesSchema, testIndicatorSeries({ points }))).toContain(
      "points.1.year",
    );
  });

  it("fact → projection → extrapolation の順でない系列は弾かれる", () => {
    const points = [
      { year: 2020, value: 1, kind: "projection" as const },
      { year: 2025, value: 2, kind: "fact" as const },
    ];
    expect(issuePaths(IndicatorSeriesSchema, testIndicatorSeries({ points }))).toContain(
      "points.1.kind",
    );
  });

  it("指標IDと場所が食い違うと弾かれる", () => {
    expect(issuePaths(IndicatorSeriesSchema, testIndicatorSeries({ place: "US" }))).toContain("id");
  });

  it("projection の点だけの系列でも出典が必須（P1 の決定1）", () => {
    const points = [{ year: 2030, value: 1, kind: "projection" as const }];
    expect(
      issuePaths(IndicatorSeriesSchema, testIndicatorSeries({ points, sources: [] })),
    ).toContain("sources");
    const extrapolated = [{ year: 2055, value: 1, kind: "extrapolation" as const }];
    expect(
      IndicatorSeriesSchema.safeParse(testIndicatorSeries({ points: extrapolated, sources: [] }))
        .success,
    ).toBe(true);
  });

  it("期間・集計・名目実質のどれかが欠けると弾かれる（P1 の決定3）", () => {
    for (const key of ["period", "aggregation", "priceBasis"] as const) {
      const { [key]: _omitted, ...rest } = testIndicatorSeries();
      expect(issuePaths(IndicatorSeriesSchema, rest)).toContain(key);
    }
  });

  it("実質の系列には基準年が必要", () => {
    const real = testIndicatorSeries({ priceBasis: { kind: "real", baseYear: 2015 } });
    expect(IndicatorSeriesSchema.safeParse(real).success).toBe(true);
    const noBase = testIndicatorSeries({ priceBasis: { kind: "real" } as never });
    expect(issuePaths(IndicatorSeriesSchema, noBase)).toContain("priceBasis.baseYear");
  });

  it("基準日時点の系列には基準日（MM-DD）が必要で、それ以外には書けない", () => {
    const pointInTime = testIndicatorSeries({ aggregation: "point_in_time" });
    expect(issuePaths(IndicatorSeriesSchema, pointInTime)).toContain("referenceDate");
    const ok = testIndicatorSeries({ aggregation: "point_in_time", referenceDate: "01-01" });
    expect(IndicatorSeriesSchema.safeParse(ok).success).toBe(true);
    const misplaced = testIndicatorSeries({ referenceDate: "01-01" });
    expect(issuePaths(IndicatorSeriesSchema, misplaced)).toContain("referenceDate");
    const badDate = testIndicatorSeries({ aggregation: "point_in_time", referenceDate: "13-01" });
    expect(issuePaths(IndicatorSeriesSchema, badDate)).toContain("referenceDate");
  });

  it("指数の基準は 2020・1991Q1・2020-01・1982/1984 の形式だけを受け付ける", () => {
    for (const period of ["2020", "1991Q1", "2020-01", "1982/1984"]) {
      const series = testIndicatorSeries({ indexBase: { period, value: 100 } });
      expect(IndicatorSeriesSchema.safeParse(series).success).toBe(true);
    }
    const bad = testIndicatorSeries({ indexBase: { period: "2020年", value: 100 } });
    expect(issuePaths(IndicatorSeriesSchema, bad)).toContain("indexBase.period");
  });
});

describe("SpilloverRuleSchema", () => {
  it("正しいルールは通る。遅れが負（日本が先行）でもよい", () => {
    expect(SpilloverRuleSchema.safeParse(testSpilloverRule()).success).toBe(true);
    const japanLeads = testSpilloverRule({ lagYears: { estimate: -10, min: -15, max: -5 } });
    expect(SpilloverRuleSchema.safeParse(japanLeads).success).toBe(true);
  });

  it("min ≤ estimate ≤ max でない遅れは弾かれる", () => {
    const rule = testSpilloverRule({ lagYears: { estimate: 2, min: 3, max: 8 } });
    expect(issuePaths(SpilloverRuleSchema, rule)).toContain("lagYears");
  });

  it("strength が 0〜1 の範囲外なら弾かれる", () => {
    expect(issuePaths(SpilloverRuleSchema, testSpilloverRule({ strength: 1.2 }))).toContain(
      "strength",
    );
  });

  it("verified なのに根拠がないルールは弾かれる", () => {
    expect(issuePaths(SpilloverRuleSchema, testSpilloverRule({ evidence: [] }))).toContain(
      "evidence",
    );
    const unverified = testSpilloverRule({ evidence: [], verified: false });
    expect(SpilloverRuleSchema.safeParse(unverified).success).toBe(true);
  });
});

describe("InstitutionRuleTableSchema", () => {
  it("正しい制度テーブルは通る", () => {
    expect(InstitutionRuleTableSchema.safeParse(testInstitutionRule()).success).toBe(true);
  });

  it("出典のない版は弾かれる（ルール1）", () => {
    const base = testInstitutionRule();
    const [first, second] = base.versions;
    if (first === undefined || second === undefined) throw new Error("fixture");
    const rule = { ...base, versions: [first, { ...second, sources: [] }] };
    expect(issuePaths(InstitutionRuleTableSchema, rule)).toContain("versions.1.sources");
  });

  it("施行日が昇順でない版は弾かれる", () => {
    const base = testInstitutionRule();
    const rule = { ...base, versions: [...base.versions].reverse() };
    expect(issuePaths(InstitutionRuleTableSchema, rule)).toContain("versions.1.effectiveFrom");
  });

  it("前の版の失効日が次の版の施行日より後（期間が重なる）なら弾かれる", () => {
    const base = testInstitutionRule();
    const [first, second] = base.versions;
    if (first === undefined || second === undefined) throw new Error("fixture");
    const rule = { ...base, versions: [{ ...first, effectiveUntil: "1996-01-01" }, second] };
    expect(issuePaths(InstitutionRuleTableSchema, rule)).toContain("versions.0.effectiveUntil");
  });

  it("単位が定義されていないパラメータは弾かれる", () => {
    const rule = testInstitutionRule({ paramUnits: { basic_deduction: "円/年" } });
    expect(issuePaths(InstitutionRuleTableSchema, rule)).toContain("versions.0.params.rates");
  });

  it("累進表は upTo の昇順で、最後の段だけ上限なしにする", () => {
    const base = testInstitutionRule();
    const [first] = base.versions;
    if (first === undefined) throw new Error("fixture");
    const brokenRates = [
      { upTo: 5_000_000, rate: 0.1 },
      { upTo: 3_000_000, rate: 0.2 },
    ];
    const rule = { ...base, versions: [{ ...first, params: { rates: brokenRates } }] };
    const paths = issuePaths(InstitutionRuleTableSchema, rule);
    expect(paths).toContain("versions.0.params.rates.1.upTo");
  });
});

describe("InstitutionRuleTableSchema の金額の区分表", () => {
  it("給与所得控除のような区分表（rate × x + amount）を受け付ける", () => {
    const base = testInstitutionRule({
      paramUnits: { deduction: "円/年（収入は円/年）" },
    });
    const [first] = base.versions;
    if (first === undefined) throw new Error("fixture");
    const deduction = [
      { upTo: 1_625_000, rate: 0, amount: 550_000 },
      { upTo: 1_800_000, rate: 0.4, amount: -100_000 },
      { upTo: null, rate: 0, amount: 1_950_000 },
    ];
    const rule = { ...base, versions: [{ ...first, params: { deduction } }] };
    expect(InstitutionRuleTableSchema.safeParse(rule).success).toBe(true);
  });

  it("区分表の upTo が昇順でなければ弾かれる", () => {
    const base = testInstitutionRule({ paramUnits: { deduction: "円/年" } });
    const [first] = base.versions;
    if (first === undefined) throw new Error("fixture");
    const deduction = [
      { upTo: 2_000_000, rate: 0, amount: 1 },
      { upTo: 1_000_000, rate: 0, amount: 2 },
      { upTo: null, rate: 0, amount: 3 },
    ];
    const rule = { ...base, versions: [{ ...first, params: { deduction } }] };
    expect(issuePaths(InstitutionRuleTableSchema, rule).length).toBeGreaterThan(0);
  });
});

function testCrossSection(overrides: Partial<CrossSectionTable> = {}): CrossSectionTable {
  return {
    id: "jp.test_table",
    place: "JP",
    title: "テスト用の表",
    unit: "千円/年",
    year: 2025,
    kind: "fact",
    dimensions: {
      education: { title: "学歴", values: { high_school: "高校", university: "大学" } },
      age: { title: "年齢", values: { "20_24": "20〜24歳" } },
    },
    rows: [
      { dims: { education: "high_school", age: "20_24" }, value: 3000 },
      { dims: { education: "university", age: "20_24" }, value: 3500 },
    ],
    sources: [testSourceRef()],
    ...overrides,
  };
}

describe("CrossSectionTableSchema", () => {
  it("正しい断面の表は通る", () => {
    expect(CrossSectionTableSchema.safeParse(testCrossSection()).success).toBe(true);
  });

  it("出典のない表は弾かれる（ルール1）", () => {
    expect(issuePaths(CrossSectionTableSchema, testCrossSection({ sources: [] }))).toContain(
      "sources",
    );
  });

  it("軸の定義にない値や、軸の足りない行は弾かれる", () => {
    const rows = [
      { dims: { education: "graduate", age: "20_24" }, value: 1 },
      { dims: { education: "university" }, value: 2 },
    ];
    const paths = issuePaths(CrossSectionTableSchema, testCrossSection({ rows }));
    expect(paths).toContain("rows.0.dims.education");
    expect(paths).toContain("rows.1.dims");
  });

  it("同じ軸の組み合わせの行が重複していれば弾かれる", () => {
    const row = { dims: { education: "university", age: "20_24" }, value: 1 };
    expect(issuePaths(CrossSectionTableSchema, testCrossSection({ rows: [row, row] }))).toContain(
      "rows.1",
    );
  });
});

function testPlaceSeries(overrides: Partial<PlaceSeriesTable> = {}): PlaceSeriesTable {
  return {
    id: "jp.test_land_price",
    place: "JP",
    title: "テスト用の市区町村の地価",
    unit: "円/m²",
    period: "calendar_year",
    aggregation: "point_in_time",
    referenceDate: "01-01",
    priceBasis: { kind: "nominal" },
    places: {
      "JP-28214": {
        name: "宝塚市",
        parent: "兵庫県",
        points: [
          { year: 1983, value: 192571, kind: "fact" },
          { year: 1984, value: 200000, kind: "fact" },
        ],
      },
    },
    sources: [testSourceRef()],
    ...overrides,
  };
}

describe("PlaceSeriesTableSchema", () => {
  it("正しい表は通る", () => {
    expect(PlaceSeriesTableSchema.safeParse(testPlaceSeries()).success).toBe(true);
  });

  it("出典のない表は弾かれる（ルール1）", () => {
    expect(issuePaths(PlaceSeriesTableSchema, testPlaceSeries({ sources: [] }))).toContain(
      "sources",
    );
  });

  it("場所の点の年が昇順でなければ、その場所の点の位置で弾かれる", () => {
    const places = {
      "JP-28214": {
        name: "宝塚市",
        parent: "兵庫県",
        points: [
          { year: 1984, value: 1, kind: "fact" as const },
          { year: 1983, value: 2, kind: "fact" as const },
        ],
      },
    };
    expect(issuePaths(PlaceSeriesTableSchema, testPlaceSeries({ places }))).toContain(
      "places.JP-28214.points.1.year",
    );
  });

  it("表の場所の下にない場所コードや、場所が1つもない表は弾かれる", () => {
    const entry = testPlaceSeries().places["JP-28214"];
    if (entry === undefined) throw new Error("fixture");
    expect(
      issuePaths(PlaceSeriesTableSchema, testPlaceSeries({ places: { "US-06": entry } })),
    ).toContain("places.US-06");
    expect(issuePaths(PlaceSeriesTableSchema, testPlaceSeries({ places: {} }))).toContain("places");
  });

  it("基準日時点の表には基準日が必要", () => {
    expect(
      issuePaths(PlaceSeriesTableSchema, testPlaceSeries({ referenceDate: undefined })),
    ).toContain("referenceDate");
  });
});

describe("SaveDataSchema", () => {
  it("正しいセーブデータは通り、JSON に書き出して読み直しても同じになる", () => {
    const save = testSaveData();
    const restored = SaveDataSchema.parse(JSON.parse(JSON.stringify(save)));
    expect(restored).toStrictEqual(save);
  });

  it("配分の合計が100でない年は弾かれる", () => {
    const time = { ...allIn("work"), learning: 10 };
    const save = testSaveData({
      choices: [
        { year: 1990, allocation: { time, money: allIn("finance"), stamina: allIn("health") } },
      ],
    });
    expect(issuePaths(SaveDataSchema, save)).toContain("choices.0.allocation.time");
  });

  it("選択の年が昇順でない・期間外なら弾かれる", () => {
    const allocation = { time: allIn("work"), money: allIn("finance"), stamina: allIn("health") };
    const unsorted = testSaveData({
      choices: [
        { year: 1991, allocation },
        { year: 1990, allocation },
      ],
    });
    expect(issuePaths(SaveDataSchema, unsorted)).toContain("choices.1.year");
    const outOfRange = testSaveData({ choices: [{ year: 2070, allocation }] });
    expect(issuePaths(SaveDataSchema, outOfRange)).toContain("choices.0.year");
  });

  it("何も選んでいない年の記録は弾かれる", () => {
    expect(issuePaths(SaveDataSchema, testSaveData({ choices: [{ year: 1990 }] }))).toContain(
      "choices.0",
    );
  });

  it("シードは32ビット符号なし整数だけを受け付ける", () => {
    for (const seed of [-1, 2 ** 32, 1.5]) {
      expect(issuePaths(SaveDataSchema, testSaveData({ seed }))).toContain("seed");
    }
  });

  it("startYear が endYear より後なら弾かれる", () => {
    const base = testSaveData();
    const save = testSaveData({ initial: { ...base.initial, startYear: 2061 }, choices: [] });
    expect(issuePaths(SaveDataSchema, save)).toContain("initial.startYear");
  });
});

describe("街への働きかけと商売の動き（D8）", () => {
  it("働きかけだけ・商売の動きだけの年も記録できる", () => {
    const save = testSaveData({
      choices: [
        { year: 2000, townAction: "children" },
        { year: 2001, businessMove: "open_shop" },
      ],
    });
    expect(issuePaths(SaveDataSchema, save)).toStrictEqual([]);
  });

  it("商売の動きと就職の応募は、同じ年に選べない", () => {
    const save = testSaveData({
      choices: [
        {
          year: 2000,
          businessMove: "open_shop",
          jobApplication: { firmSize: "small", employment: "regular" },
        },
      ],
    });
    expect(issuePaths(SaveDataSchema, save).length).toBeGreaterThan(0);
  });
});

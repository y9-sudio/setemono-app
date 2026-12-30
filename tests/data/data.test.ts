/**
 * データ検証テスト（P1）。data/ 以下のデータファイルがスキーマを通り、出典IDが台帳にあることを確かめる。
 * データそのものは scripts/ のスクリプトで作る（手で編集しない）。
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  CrossSectionTableSchema,
  EventCardSchema,
  IndicatorSeriesSchema,
  InstitutionRuleTableSchema,
  PlaceSeriesTableSchema,
  SourceRegistrySchema,
  findUnknownSourceIds,
  type IndicatorSeries,
  type SourceRef,
} from "@toki/schema";
import { describe, expect, it } from "vitest";
import {
  DATA,
  REGION_DIRS,
  ROOT,
  eventCardFiles,
  expectedDataDir,
  expectedIndicatorDir,
  indicatorFiles,
  loadEventCards,
  loadRules,
  loadPlaceTables,
  loadTables,
  placeTableFiles,
  ruleFiles,
  tableFiles,
} from "../support/load-data";

/** P1 で承認された主要指標（日本12本・アメリカ8本）。取得できていないものは data/TODO.md に書く。 */
const P1_INDICATORS = [
  "jp.population",
  "jp.total_fertility_rate",
  "jp.aging_rate",
  "jp.real_gdp",
  "jp.cpi",
  "jp.unemployment_rate",
  "jp.basic_discount_rate",
  "jp.jgb_10y_yield",
  "jp.usd_jpy",
  "jp.nominal_wage_index",
  "jp.residential_land_price",
  "jp.housing_starts",
  "us.population",
  "us.total_fertility_rate",
  "us.real_gdp",
  "us.cpi",
  "us.unemployment_rate",
  "us.federal_funds_rate",
  "us.treasury_10y_yield",
  "us.house_price_index",
] as const;

/** P2 で承認された波及ルールの検証に使う指標（日米で同じ定義の組）。取得できていないものは data/TODO.md に書く。 */
const P2_SPILLOVER_INDICATORS = [
  "us.aging_rate",
  "jp.working_age_share",
  "us.working_age_share",
  "jp.internet_users",
  "us.internet_users",
  "jp.mobile_subscriptions",
  "us.mobile_subscriptions",
  "jp.female_lfpr",
  "us.female_lfpr",
  "jp.services_employment_share",
  "us.services_employment_share",
  "jp.industry_employment_share",
  "us.industry_employment_share",
  "jp.university_enrollment_rate",
  "us.college_enrollment_rate",
  "jp.ecommerce_share",
  "us.ecommerce_share",
  "jp.car_ownership",
  "us.car_ownership",
  "jp.one_person_household_share",
  "us.one_person_household_share",
] as const;

/** P2 で承認されたマクロモデルの入力（macro/DESIGN.md）。 */
const P2_MACRO_INDICATORS = [
  "world.crude_oil_price",
  "jp.real_gdp_ppp",
  "us.real_gdp_ppp",
] as const;

/**
 * P3 の阪神間（宝塚市）の主要指標（人口・年齢構成・地価・商業・財政）。
 * インフラと防災は出来事カードで扱う。取得できていない期間は data/TODO.md に書く。
 */
const P3_REGION_INDICATORS = [
  "jp-28214.population",
  "jp-28214.households",
  "jp-28214.child_population_share",
  "jp-28214.working_age_share",
  "jp-28214.aging_rate",
  "jp-28214.residential_land_price",
  "jp-28214.residential_land_price_change",
  "jp-28214.retail_sales",
  "jp-28214.general_account_revenue",
  "jp-28214.general_account_expenditure",
  "jp-28214.main_households_detached",
  "jp-28214.main_households_row",
  "jp-28214.main_households_apartment_1_2f",
  "jp-28214.main_households_apartment_3_5f",
  "jp-28214.main_households_apartment_6_10f",
  "jp-28214.main_households_apartment_11f_plus",
  "jp-28214.earthquake_houses_destroyed",
  "jp-28214.earthquake_houses_half_destroyed",
] as const;

/** P12 で足した、宝塚市の隣の5つの市（尼崎・西宮・芦屋・伊丹・川西）の指標。財政だけは宝塚市と違い、普通会計。 */
const P12_CITIES = ["jp-28202", "jp-28204", "jp-28206", "jp-28207", "jp-28217"] as const;
const P12_REGION_INDICATORS = P12_CITIES.flatMap((city) =>
  P3_REGION_INDICATORS.map((id) =>
    id.replace("jp-28214.", `${city}.`).replace(".general_account_", ".ordinary_account_"),
  ),
);

/** P13 で足した13市町（三田市・猪名川町・北摂の7市3町・大阪市）の指標。大阪府の市町の震災の住宅の被害は、使える表がまだない。 */
const P13_PLACES = [
  "jp-27100",
  "jp-27203",
  "jp-27204",
  "jp-27205",
  "jp-27207",
  "jp-27211",
  "jp-27220",
  "jp-27224",
  "jp-27301",
  "jp-27321",
  "jp-27322",
  "jp-28219",
  "jp-28301",
] as const;
const P13_REGION_INDICATORS = P13_PLACES.flatMap((place) =>
  P3_REGION_INDICATORS.filter((id) => !id.includes("earthquake")).map((id) =>
    id.replace("jp-28214.", `${place}.`).replace(".general_account_", ".ordinary_account_"),
  ),
);

/** P14 で足した指標：2012年からの小売業の販売額（19市町）と、三田市・猪名川町の震災の住宅の被害。 */
const P14_REGION_INDICATORS = [
  ...["jp-28214", ...P12_CITIES, ...P13_PLACES].map((place) => `${place}.retail_sales_since_2012`),
  ...["jp-28219", "jp-28301"].flatMap((place) =>
    ["destroyed", "half_destroyed"].map((name) => `${place}.earthquake_houses_${name}`),
  ),
];

/** P14 で足した出来事カード（鉄道と、三田市・猪名川町の震災の被害）：ID・場所・フォルダ。 */
const P14_REGION_EVENT_CARDS = [
  ["jp-28214-1981-fukuchiyama-line-double-track", "JP-28214", "jp-hanshin"],
  ["jp-28204-1986-nishinomiya-najio-station", "JP-28204", "jp-hanshin-nishinomiya"],
  ["jp-28207-1968-hankyu-itami-elevated", "JP-28207", "jp-hanshin-itami"],
  ["jp-28207-1981-fukuchiyama-line-double-track", "JP-28207", "jp-hanshin-itami"],
  ["jp-28219-1995-earthquake-damage", "JP-28219", "jp-hanshin-sanda"],
  ["jp-28301-1978-nose-railway-nissei-line", "JP-28301", "jp-hanshin-inagawa"],
  ["jp-28301-1995-earthquake-damage", "JP-28301", "jp-hanshin-inagawa"],
  ["jp-27100-1933-midosuji-line", "JP-27100", "jp-osaka-osaka"],
  ["jp-27100-1964-midosuji-line-shin-osaka", "JP-27100", "jp-osaka-osaka"],
  ["jp-27203-1990-osaka-monorail", "JP-27203", "jp-hokusetsu-toyonaka"],
  ["jp-27205-1970-midosuji-line-esaka", "JP-27205", "jp-hokusetsu-suita"],
  ["jp-27211-2007-saito-monorail", "JP-27211", "jp-hokusetsu-ibaraki"],
  ["jp-27224-1997-osaka-monorail-settsu", "JP-27224", "jp-hokusetsu-settsu"],
  ["jp-27301-2008-jr-shimamoto-station", "JP-27301", "jp-hokusetsu-shimamoto"],
] as const;

/** P15 で足した神戸市・京都市の指標。1950年より前は、国勢調査の年だけの別の指標。神戸市は震災の住宅の被害もある。 */
const P15_PLACES = ["jp-28100", "jp-26100"] as const;
const P15_REGION_INDICATORS = P15_PLACES.flatMap((place) => [
  ...P3_REGION_INDICATORS.filter((id) => place === "jp-28100" || !id.includes("earthquake")).map(
    (id) => id.replace("jp-28214.", `${place}.`).replace(".general_account_", ".ordinary_account_"),
  ),
  `${place}.retail_sales_since_2012`,
  `${place}.population_before_1950`,
]);

/** P15 で足した神戸市・京都市の出来事カード：ID・場所・フォルダ。 */
const P15_REGION_EVENT_CARDS = [
  ["jp-28100-1889-kobe-city-founded", "JP-28100", "jp-hyogo-kobe"],
  ["jp-28100-1945-kobe-air-raid", "JP-28100", "jp-hyogo-kobe"],
  ["jp-28100-1956-designated-city", "JP-28100", "jp-hyogo-kobe"],
  ["jp-28100-1971-tram-abolished", "JP-28100", "jp-hyogo-kobe"],
  ["jp-28100-1977-subway-seishin", "JP-28100", "jp-hyogo-kobe"],
  ["jp-28100-1981-portopia", "JP-28100", "jp-hyogo-kobe"],
  ["jp-28100-1995-earthquake-damage", "JP-28100", "jp-hyogo-kobe"],
  ["jp-28100-2006-kobe-airport", "JP-28100", "jp-hyogo-kobe"],
  ["jp-26100-1889-kyoto-city-founded", "JP-26100", "jp-kyoto-kyoto"],
  ["jp-26100-1931-city-expansion", "JP-26100", "jp-kyoto-kyoto"],
  ["jp-26100-1945-umamachi-air-raid", "JP-26100", "jp-kyoto-kyoto"],
  ["jp-26100-1956-designated-city", "JP-26100", "jp-kyoto-kyoto"],
  ["jp-26100-1978-tram-abolished", "JP-26100", "jp-kyoto-kyoto"],
  ["jp-26100-1981-subway-karasuma", "JP-26100", "jp-kyoto-kyoto"],
  ["jp-26100-1994-world-heritage", "JP-26100", "jp-kyoto-kyoto"],
  ["jp-26100-1997-climate-conference", "JP-26100", "jp-kyoto-kyoto"],
  ["jp-26100-2005-keihoku-merger", "JP-26100", "jp-kyoto-kyoto"],
  ["jp-26100-2007-landscape-policy", "JP-26100", "jp-kyoto-kyoto"],
] as const;

/** P16 で足した41の市区町（関西・熊本・関東・福岡・北海道・沖縄・ほかの大都市圏）の指標。 */
const P16_PLACES = Object.keys(REGION_DIRS).filter(
  (place) =>
    /^jp-\d{5}$/.test(place) &&
    ![...P12_CITIES, ...P13_PLACES, ...P15_PLACES, "jp-28214"].some((old) => old === place),
);
const P16_REGION_INDICATORS = P16_PLACES.flatMap((place) => [
  ...P3_REGION_INDICATORS.filter((id) => !id.includes("earthquake")).map((id) =>
    id.replace("jp-28214.", `${place}.`).replace(".general_account_", ".ordinary_account_"),
  ),
  `${place}.retail_sales_since_2012`,
]);

/** P18 で足した、1983年より前の住宅地の地価（調べた地点が違うので、1983年からの指標とは別の指標）。 */
const P18_REGION_INDICATORS = ["jp-14100", "jp-14130", "jp-14150", "jp-23100"].map(
  (place) => `${place}.residential_land_price_before_1983`,
);

/** P19 で足した中国・韓国・ドイツの指標（3か国とも同じ10本）。 */
const P19_COUNTRY_INDICATORS = ["cn", "kr", "de"].flatMap((country) =>
  [
    "population",
    "total_fertility_rate",
    "aging_rate",
    "working_age_share",
    "real_gdp",
    "real_gdp_ppp",
    "cpi",
    "unemployment_rate",
    "internet_users",
    "mobile_subscriptions",
  ].map((name) => `${country}.${name}`),
);

/** P16 で足した府県（健康保険料率は都道府県ごとに違う）。 */
const P16_PREFECTURES = [
  "01",
  "04",
  "08",
  "09",
  "10",
  "11",
  "12",
  "13",
  "14",
  "15",
  "22",
  "23",
  "25",
  "29",
  "30",
  "33",
  "34",
  "40",
  "43",
  "47",
] as const;

/**
 * P3 の阪神間（宝塚市・兵庫県）の出来事カード。scripts/build_event_cards.py が出典の本文で文言を確かめて作る。
 * 鉄道のカードは、確かめられる出典が見つかったものを P14 で足した（P14_REGION_EVENT_CARDS）。
 */
const P3_REGION_EVENT_CARDS = [
  "jp-28214-1954-takarazuka-city-founded",
  "jp-28214-1970-nakayamadai-new-town",
  "jp-28214-1987-population-200000",
  "jp-28-1995-hanshin-awaji-earthquake",
  "jp-28214-1995-earthquake-damage",
] as const;

/** P4 の人生モデルの生活費に使う指標（家計調査）。 */
const P4_LIFE_INDICATORS = ["jp.household_consumption", "jp.household_size"] as const;

/** P11 の1960年より前（前史）の指標と、15歳の進路に使う高校進学率。期間は指標ごとに違う（data/TODO.md）。 */
const P11_EARLY_INDICATORS = [
  "jp.population_before_1960",
  "jp.aging_rate_before_1960",
  "jp.cpi_before_1960",
  "jp.monthly_cash_earnings_before_1970",
  "jp.household_consumption_cities_before_1963",
  "jp.household_size_cities_before_1963",
  "jp.household_consumption_nonfarm_before_2000",
  "jp.household_size_nonfarm_before_2000",
  "jp.high_school_enrollment_rate",
  "jp-28214.population_before_city",
] as const;

/** 1960年より前の点を持ってよい指標（P11）と、その最初の年。ほかの指標は1960年から。 */
const FIRST_YEARS: Readonly<Record<string, number>> = {
  "jp.population_before_1960": 1920,
  "jp.aging_rate_before_1960": 1920,
  "jp-28214.population_before_city": 1920,
  "jp.cpi_before_1960": 1947,
  "jp.monthly_cash_earnings_before_1970": 1947,
  "jp.household_consumption_cities_before_1963": 1947,
  "jp.household_size_cities_before_1963": 1947,
  "jp.high_school_enrollment_rate": 1950,
  "jp.unemployment_rate": 1953,
  "jp.university_enrollment_rate": 1954,
  "jp-28214.population": 1955,
  "jp-28214.households": 1955,
  ...Object.fromEntries(P12_CITIES.map((city) => [`${city}.population`, 1950])),
  "jp-28204.households": 1951,
  ...Object.fromEntries(P13_PLACES.map((place) => [`${place}.population`, 1950])),
  "jp-27100.households": 1950,
  "jp-27203.households": 1955,
  "jp-27224.households": 1950,
  ...Object.fromEntries(
    P15_PLACES.flatMap((place) => [
      [`${place}.population`, 1950],
      [`${place}.households`, 1950],
      [`${place}.population_before_1950`, 1920],
    ]),
  ),
  // P18：国勢調査の報告書や市の表で埋めた、1960年より前の世帯数と年齢の割合
  "jp-14100.households": 1950,
  "jp-23100.households": 1955,
  "jp-26209.households": 1950,
  "jp-47211.households": 1955,
  ...Object.fromEntries(
    (
      [
        ["jp-13104", 1950],
        ["jp-14100", 1950],
        ["jp-23100", 1955],
      ] as const
    ).flatMap(([place, year]) =>
      ["child_population_share", "working_age_share", "aging_rate"].map((key) => [
        `${place}.${key}`,
        year,
      ]),
    ),
  ),
  // 那覇市は、いまの区域の1950・1955年の値がない（data/TODO.md）
  ...Object.fromEntries(
    P16_PLACES.filter((place) => place !== "jp-47201").map((place) => [
      `${place}.population`,
      1950,
    ]),
  ),
};

/** P5 の住宅ローンの金利の土台（scripts/toki_data/fetch_jp_loan_rates.py）。 */
const P5_LOAN_INDICATORS = [
  "jp.housing_finance_agency_base_rate",
  "jp.short_term_prime_rate",
] as const;

/** P5 の就職のズームインで使う指標（scripts/toki_data/fetch_jp_job_openings.py）。 */
const P5_JOB_INDICATORS = ["jp.job_openings_ratio"] as const;

/** P20：日本からの輸出額の、名目GDPに対する割合（scripts/toki_data/fetch_jp_customs_trade.py）。 */
const P20_EXPORT_INDICATORS = ["us", "cn", "kr", "de"].map((c) => `jp.export_share_${c}`);

/** P21：全国と舞台の市区町村の、失業率・産業・製造業（scripts/toki_data/fetch_jp_town_industry.py）。 */
const P21_TOWN_INDICATORS = [
  "jp",
  ...Object.keys(REGION_DIRS).filter((place) => /^jp-\d{5}$/.test(place)),
].flatMap((place) =>
  ["census_unemployment_rate", "secondary_industry_share", "manufacturing_workers"].map(
    (name) => `${place}.${name}`,
  ),
);

/** P5 の場所ごとの時系列の表（scripts/build_place_tables.py）。 */
const P5_PLACE_TABLES = [
  "jp.residential_land_price_by_municipality",
  "jp.residential_building_cost_wood",
  "jp.residential_building_cost_non_wood",
  // P21：舞台の市区町村の失業率と第2次産業の割合
  "jp.census_unemployment_rate_by_municipality",
  "jp.secondary_industry_share_by_municipality",
] as const;

/**
 * P4 の年度別の制度（scripts/build_institutions.py が出典の本文で値を確かめて作る）。
 * 出典の取れる版だけを入れ、取れない年は data/TODO.md に書く（2026-12-06 承認）。
 */
const P4_RULES = [
  "jp.income_tax",
  "jp.reconstruction_surtax",
  "jp.employment_income_deduction",
  "jp.basic_deduction",
  "jp.resident_tax",
  "jp.resident_tax_basic_deduction",
  "jp.employment_insurance",
  "jp.welfare_pension_insurance",
  "jp-28.health_insurance",
  "jp-27.health_insurance",
  "jp-26.health_insurance",
  ...P16_PREFECTURES.map((code) => `jp-${code}.health_insurance`),
  "jp.old_age_pension",
  // P11：生年月日ごとの経過措置
  "jp.old_age_pension_birth_cohort",
  // P5：住宅ローン控除（居住年別）
  "jp.housing_loan_deduction",
] as const;

/** P4 の断面の表（scripts/build_tables.py）。 */
const P4_TABLES = [
  "jp.annual_earnings_by_age_education",
  // P5：就職のズームイン（雇用形態・企業規模別の年収）
  "jp.annual_earnings_by_age_employment_firm_size",
  // P11：生まれた年代ごとの最終学歴
  "jp.education_by_age_1990",
  // P21：業種別の年収と、輸出が産業別に生んだ付加価値
  "jp.annual_earnings_by_age_industry",
  "jp.value_added_by_industry_and_demand",
] as const;

const APPROVED_INDICATORS = [
  ...P1_INDICATORS,
  ...P2_SPILLOVER_INDICATORS,
  ...P2_MACRO_INDICATORS,
  ...P3_REGION_INDICATORS,
  ...P4_LIFE_INDICATORS,
  ...P5_LOAN_INDICATORS,
  ...P5_JOB_INDICATORS,
  ...P11_EARLY_INDICATORS,
  ...P12_REGION_INDICATORS,
  ...P13_REGION_INDICATORS,
  ...P14_REGION_INDICATORS,
  ...P15_REGION_INDICATORS,
  ...P16_REGION_INDICATORS,
  ...P18_REGION_INDICATORS,
  ...P19_COUNTRY_INDICATORS,
  ...P20_EXPORT_INDICATORS,
  ...P21_TOWN_INDICATORS,
];

function readJson(file: string): unknown {
  return JSON.parse(readFileSync(file, "utf-8")) as unknown;
}

const registry = SourceRegistrySchema.parse(readJson(path.join(DATA, "sources.json")));
const files = indicatorFiles();
const series: { file: string; data: IndicatorSeries }[] = files.map((file) => ({
  file,
  data: IndicatorSeriesSchema.parse(readJson(file)),
}));

describe("出典台帳（data/sources.json）", () => {
  it("スキーマを通る", () => {
    expect(registry.sources.length).toBeGreaterThan(0);
  });

  it("data/SOURCES.md に台帳のすべての出典が載っている（生成し忘れの検出）", () => {
    const markdown = readFileSync(path.join(DATA, "SOURCES.md"), "utf-8");
    for (const record of registry.sources) {
      expect(markdown, record.id).toContain(`### \`${record.id}\``);
    }
  });
});

describe("指標の時系列（data/world/、data/countries/*/、data/regions/*/ の indicators/*.json）", () => {
  it("ファイルが1つ以上ある", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files.map((file) => [path.relative(ROOT, file), file]))(
    "%s はスキーマを通り、置き場所と ID が合っている",
    (_label, file) => {
      const data = IndicatorSeriesSchema.parse(readJson(file));
      const name = data.id.slice(data.id.indexOf(".") + 1);
      expect(path.basename(file, ".json")).toBe(name);
      expect(path.relative(DATA, path.dirname(file))).toBe(expectedIndicatorDir(data.id));
    },
  );

  it("すべての出典IDが台帳にある（ルール1）", () => {
    const refs: SourceRef[] = series.flatMap(({ data }) => data.sources);
    expect(findUnknownSourceIds(registry, refs)).toStrictEqual([]);
  });

  it("規約で再配布が不可の出典も、出典として表示できる文面を持っている（ルール7）", () => {
    for (const { data } of series) {
      for (const ref of data.sources) {
        const record = registry.sources.find((source) => source.id === ref.sourceId);
        expect(
          record?.license.attributionRequired === false || record?.license.attribution,
        ).toBeTruthy();
      }
    }
  });

  it("承認された指標（P1 の20本、P2 の波及ルール用・マクロモデル用、P3 の宝塚市、P4 の生活費、P12〜P16 で足した市区町など）以外が混ざっていない", () => {
    const allowed = new Set<string>(APPROVED_INDICATORS);
    for (const { data } of series) {
      expect(allowed.has(data.id), data.id).toBe(true);
    }
  });

  it("史実の点は 1960〜2025年（前史のある指標は、その最初の年から）の範囲にある", () => {
    for (const { data } of series) {
      for (const point of data.points) {
        expect(point.kind).toBe("fact");
        expect(point.year, data.id).toBeGreaterThanOrEqual(FIRST_YEARS[data.id] ?? 1960);
        expect(point.year).toBeLessThanOrEqual(2025);
      }
    }
  });

  it("1960〜2025年に欠けがある指標は data/TODO.md に載っている", () => {
    const todo = readFileSync(path.join(DATA, "TODO.md"), "utf-8");
    for (const { data } of series) {
      const years = data.points.map((point) => point.year);
      const complete = years.filter((year) => year >= 1960).length === 2025 - 1960 + 1;
      if (!complete) expect(todo, data.id).toContain(`\`${data.id}\``);
    }
  });

  it("取得できていない指標は data/TODO.md に載っている", () => {
    const present = new Set(series.map(({ data }) => data.id));
    const todo = readFileSync(path.join(DATA, "TODO.md"), "utf-8");
    for (const id of APPROVED_INDICATORS.filter((indicator) => !present.has(indicator))) {
      expect(todo, id).toContain(`\`${id}\``);
    }
  });
});

describe("事実カード（data/world/、data/countries/*/、data/regions/*/ の events/*.json）", () => {
  const cards = loadEventCards();

  it("P16 で足した市区町には、生まれたときの出典つきの事実カードがある", () => {
    expect(P16_PLACES).toHaveLength(41);
    for (const place of P16_PLACES) {
      const own = cards.filter((card) => card.place === place.toUpperCase());
      expect(
        own.some(({ id }) => /-(city|town|village|ward)-founded$/.test(id)),
        place,
      ).toBe(true);
      for (const card of own) {
        expect(card, card.id).toMatchObject({ kind: "fact", status: "ok", layer: "local" });
        expect(card.sources.length, card.id).toBeGreaterThan(0);
      }
    }
  });

  it("舞台に選べる市区町には2枚以上（豊能町だけは1枚）、その都道府県には1枚以上のカードがある（P17）", () => {
    const count = (place: string) => cards.filter((card) => card.place === place).length;
    const places = Object.keys(REGION_DIRS).filter((place) => /^jp-\d{5}$/.test(place));
    expect(places).toHaveLength(62);
    const few = places.filter((place) => count(place.toUpperCase()) < 2);
    // data/TODO.md の todo-p17-more-city-cards
    expect(few).toStrictEqual(["jp-27321"]);
    for (const prefecture of new Set(places.map((place) => place.slice(0, 5).toUpperCase()))) {
      expect(count(prefecture), prefecture).toBeGreaterThan(0);
    }
  });

  it("産業の出来事のカード（P22）は74枚あり、47の市区町・福岡県と熊本県・全国にある", () => {
    const industry = cards.filter((card) => card.topics?.includes("industry") === true);
    expect(industry).toHaveLength(74);
    const places = new Set(industry.map(({ place }) => place));
    expect([...places].filter((place) => /^JP-\d{5}$/.test(place))).toHaveLength(47);
    expect(industry.filter(({ place }) => place === "JP")).toHaveLength(7);
    for (const card of industry) {
      expect(card, card.id).toMatchObject({ kind: "fact", status: "ok" });
      expect(card.sources.length, card.id).toBeGreaterThan(0);
    }
  });

  it("史実のカードは2025年まで（2026年からは予測の期間）", () => {
    for (const card of cards.filter(({ kind }) => kind === "fact")) {
      expect(Number(card.date.slice(0, 4)), card.id).toBeLessThanOrEqual(2025);
    }
  });

  it.each(eventCardFiles().map((file) => [path.relative(ROOT, file), file]))(
    "%s はスキーマを通り、ファイル名と ID が合っている",
    (_label, file) => {
      const card = EventCardSchema.parse(readJson(file));
      expect(path.basename(file, ".json")).toBe(card.id);
    },
  );

  it("ID が重複していない", () => {
    const ids = cards.map((card) => card.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("すべての出典IDが台帳にある（ルール1）", () => {
    expect(
      findUnknownSourceIds(
        registry,
        cards.flatMap((card) => card.sources),
      ),
    ).toStrictEqual([]);
  });
  it.each(P3_REGION_EVENT_CARDS.map((id) => [id]))(
    "P3 の阪神間のカード %s が data/regions/jp-hanshin/events/ にあり、出典つきの史実である",
    (id) => {
      const file = eventCardFiles().find((candidate) => path.basename(candidate, ".json") === id);
      expect(file, id).toBeDefined();
      expect(path.relative(DATA, path.dirname(file ?? "")).split(path.sep)).toStrictEqual([
        "regions",
        "jp-hanshin",
        "events",
      ]);
      const card = cards.find((candidate) => candidate.id === id);
      expect(card?.kind).toBe("fact");
      expect(card?.status).toBe("ok");
      expect(["region", "local"]).toContain(card?.layer);
      expect(["JP-28", "JP-28214"]).toContain(card?.place);
      expect(card?.sources.length ?? 0).toBeGreaterThan(0);
    },
  );

  it.each([...P14_REGION_EVENT_CARDS, ...P15_REGION_EVENT_CARDS])(
    "P14・P15 のカード %s は %s のフォルダにあり、出典つきの史実である",
    (id, place, dir) => {
      const file = eventCardFiles().find((candidate) => path.basename(candidate, ".json") === id);
      expect(path.relative(DATA, path.dirname(file ?? "")).split(path.sep)).toStrictEqual([
        "regions",
        dir,
        "events",
      ]);
      const card = cards.find((candidate) => candidate.id === id);
      expect(card).toMatchObject({ kind: "fact", status: "ok", layer: "local", place });
      expect(card?.sources.length ?? 0).toBeGreaterThan(0);
    },
  );
});

describe("年度別の制度（data/countries/*/rules/、data/regions/*/rules/）", () => {
  const rules = loadRules();

  it.each(ruleFiles().map((file) => [path.relative(ROOT, file), file]))(
    "%s はスキーマを通り、置き場所と ID が合っている",
    (_label, file) => {
      const rule = InstitutionRuleTableSchema.parse(readJson(file));
      expect(path.basename(file, ".json")).toBe(rule.id.slice(rule.id.indexOf(".") + 1));
      expect(path.relative(DATA, path.dirname(file))).toBe(expectedDataDir(rule.id, "rules"));
    },
  );

  it("P4 で作る制度がそろっていて、それ以外は混ざっていない", () => {
    expect(rules.map((rule) => rule.id).sort()).toStrictEqual([...P4_RULES].sort());
  });

  it("すべての版の出典IDが台帳にある（ルール1）", () => {
    const refs = rules.flatMap((rule) => rule.versions.flatMap((version) => version.sources));
    expect(findUnknownSourceIds(registry, refs)).toStrictEqual([]);
  });

  it("制度の欠けている期間は data/TODO.md に載っている", () => {
    const todo = readFileSync(path.join(DATA, "TODO.md"), "utf-8");
    for (const rule of rules) expect(todo, rule.id).toContain(`\`${rule.id}\``);
  });
});

describe("断面の表（data/countries/*/tables/）", () => {
  const tables = loadTables();

  it.each(tableFiles().map((file) => [path.relative(ROOT, file), file]))(
    "%s はスキーマを通り、置き場所と ID が合っている",
    (_label, file) => {
      const table = CrossSectionTableSchema.parse(readJson(file));
      expect(path.basename(file, ".json")).toBe(table.id.slice(table.id.indexOf(".") + 1));
      expect(path.relative(DATA, path.dirname(file))).toBe(expectedDataDir(table.id, "tables"));
    },
  );

  it("P4 で作る表がそろっている", () => {
    expect(tables.map((table) => table.id).sort()).toStrictEqual([...P4_TABLES].sort());
  });

  it("すべての出典IDが台帳にある（ルール1）", () => {
    expect(
      findUnknownSourceIds(
        registry,
        tables.flatMap((table) => table.sources),
      ),
    ).toStrictEqual([]);
  });
});

describe("場所ごとの時系列の表（data/countries/*/place_tables/）", () => {
  const tables = loadPlaceTables();

  it.each(placeTableFiles().map((file) => [path.relative(ROOT, file), file]))(
    "%s はスキーマを通り、置き場所と ID が合っている",
    (_label, file) => {
      const table = PlaceSeriesTableSchema.parse(readJson(file));
      expect(path.basename(file, ".json")).toBe(table.id.slice(table.id.indexOf(".") + 1));
      expect(path.relative(DATA, path.dirname(file))).toBe(
        expectedDataDir(table.id, "place_tables"),
      );
    },
  );

  it("P5 で作る表がそろっている", () => {
    expect(tables.map((table) => table.id).sort()).toStrictEqual([...P5_PLACE_TABLES].sort());
  });

  it("すべての出典IDが台帳にある（ルール1）", () => {
    expect(
      findUnknownSourceIds(
        registry,
        tables.flatMap((table) => table.sources),
      ),
    ).toStrictEqual([]);
  });

  it("関東・関西・九州と、舞台のある道県（P16）の市区町村の地価、47都道府県の建築単価がある", () => {
    const land = tables.find((table) => table.id === "jp.residential_land_price_by_municipality");
    const prefectures = new Set(Object.keys(land?.places ?? {}).map((code) => code.slice(3, 5)));
    expect([...prefectures].sort()).toStrictEqual(
      [
        1, 4, 8, 9, 10, 11, 12, 13, 14, 15, 22, 23, 25, 26, 27, 28, 29, 30, 33, 34, 40, 41, 42, 43,
        44, 45, 46, 47,
      ].map((n) => String(n).padStart(2, "0")),
    );
    expect(land?.places["JP-28214"]?.name).toBe("宝塚市");
    for (const id of [
      "jp.residential_building_cost_wood",
      "jp.residential_building_cost_non_wood",
    ]) {
      expect(Object.keys(tables.find((table) => table.id === id)?.places ?? {})).toHaveLength(47);
    }
  });
});

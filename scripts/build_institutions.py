"""年度別の制度（税・社会保険）を data/countries/jp/rules/ と data/regions/<地域>/rules/ に書き出す（P4）。

形は packages/schema の InstitutionRuleTableSchema（CLAUDE.md 5.4）。出典の文書（HTML・PDF）は実際に取得して
data/raw/ に保存し、値の根拠になる言葉が本文にあることを確かめてから書き出す（ルール1）。確かめられなければ止まる。
厚生年金と協会けんぽ（兵庫支部）の料率は、文書の表から読み取る。

出典の取れる版だけを入れる（2026-12-06 承認）。施行日が出典で確かめられず、ある年に有効だったことだけが
確かめられた版は、その年を effectiveFrom にして note にそう書く（それより前の年は「制度データなし」になる）。

使い方（リポジトリのルートで）:
    .venv/bin/python scripts/build_institutions.py
    .venv/bin/python scripts/build_institutions.py --refresh  # 保存済みの文書を使わずに取り直す
"""

from __future__ import annotations

import argparse
import json
import pathlib
import re
import sys
import unicodedata
from dataclasses import dataclass, field
from typing import Any

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from toki_data import common, documents  # noqa: E402
from toki_data.documents import Evidence  # noqa: E402

MOF = "jp-mof-tax-policy"
NTA = "jp-nta-tax-answer"
MIC = "jp-mic-local-tax"
MHLW = "jp-mhlw-website"
NENKIN = "jp-nenkin-website"
KYOUKAI = "jp-kyoukaikenpo-website"

MOF_RATES_PDF = "https://www.mof.go.jp/tax_policy/summary/income/b02_2.pdf"
NTA_RATES = "https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2260.htm"
NTA_BASIC = "https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1199.htm"
NTA_EMPLOYMENT = "https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1410.htm"
MIC_RESIDENT_PDF = "https://www.soumu.go.jp/main_content/000874330.pdf"
MIC_RESIDENT = "https://www.soumu.go.jp/main_sosiki/jichi_zeisei/czaisei/czaisei_seido/150790_06.html"
NENKIN_RATES_PDF = (
    "https://www.nenkin.go.jp/service/kounen/hokenryo/ryogaku/20140710.files/"
    "kouseinennkinnhokennryourituhyou.pdf"
)
NENKIN_PREMIUM = "https://www.nenkin.go.jp/service/kounen/hokenryo/hoshu/20150515-01.html"
MHLW_TOTAL_REMUNERATION = "https://www.mhlw.go.jp/www1/topics/nenkin-s/tp0226-1_20.html"
KYOUKAI_RATES = "https://www.kyoukaikenpo.or.jp/about/business/insurance_rate/rate_prefectures/{key}/"


@dataclass(frozen=True)
class Version:
    effective_from: str
    params: dict[str, Any]
    evidence: tuple[Evidence, ...]
    effective_until: str | None = None
    note: str | None = None


@dataclass
class Table:
    id: str
    place: str
    category: str
    title: str
    param_units: dict[str, str]
    versions: list[Version] = field(default_factory=list)


def man(value: float) -> int:
    """万円 → 円。"""
    return int(round(value * 10_000))


def rate_table(rows: list[tuple[float, float | None]]) -> list[dict[str, Any]]:
    """[(税率%, 上限の万円 or None)] → 累進表（RateBracket）。"""
    return [
        {"upTo": None if limit is None else man(limit), "rate": round(rate / 100, 4)}
        for rate, limit in rows
    ]


def mof_rates(column: str, phrases: tuple[str, ...]) -> Evidence:
    return Evidence(
        MOF,
        MOF_RATES_PDF,
        f"財務省「所得税の税率構造の推移」の {column} の列",
        ("所得税の税率構造の推移", column, *phrases),
    )


# ---------------------------------------------------------------------------
# 所得税の税率（年分。その年の1〜12月の所得に適用）
# ---------------------------------------------------------------------------

INCOME_TAX = Table(
    id="jp.income_tax",
    place="JP",
    category="tax",
    title="所得税の税率（超過累進）",
    param_units={"brackets": "割合（課税所得金額は円/年）"},
    versions=[
        Version(
            "1984-01-01",
            {
                "brackets": rate_table(
                    [
                        (10.5, 50), (12, 120), (14, 200), (17, 300), (21, 400), (25, 600),
                        (30, 800), (35, 1000), (40, 1200), (45, 1500), (50, 2000),
                        (55, 3000), (60, 5000), (65, 8000), (70, None),
                    ]
                )
            },
            (mof_rates("59年", ("10.5（～ 50）", "65（～8,000）", "70（8,000～）")),),
            note="昭和59年分。財務省の表は課税所得金額の区分と税率だけで、賦課制限（注1）は計算に入れていない。",
        ),
        Version(
            "1987-01-01",
            {
                "brackets": rate_table(
                    [
                        (10.5, 150), (12, 200), (16, 300), (20, 500), (25, 600), (30, 800),
                        (35, 1000), (40, 1200), (45, 1500), (50, 3000), (55, 5000), (60, None),
                    ]
                )
            },
            (mof_rates("62年", ("10.5（～150）", "16（～ 300）", "55（～5,000）")),),
            note="昭和62年分。",
        ),
        Version(
            "1988-01-01",
            {
                "brackets": rate_table(
                    [(10, 300), (20, 600), (30, 1000), (40, 2000), (50, 5000), (60, None)]
                )
            },
            (mof_rates("63年", ("60（5,000～）",)),),
            note="昭和63年分。",
        ),
        Version(
            "1989-01-01",
            {"brackets": rate_table([(10, 300), (20, 600), (30, 1000), (40, 2000), (50, None)])},
            (mof_rates("平成元年", ("50（2,000～）",)),),
            note="平成元年分。",
        ),
        Version(
            "1995-01-01",
            {"brackets": rate_table([(10, 330), (20, 900), (30, 1800), (40, 3000), (50, None)])},
            (mof_rates("７年", ("10（～ 330）", "50（3,000～）")),),
            note="平成7年分。",
        ),
        Version(
            "1999-01-01",
            {"brackets": rate_table([(10, 330), (20, 900), (30, 1800), (37, None)])},
            (mof_rates("11年", ("37（1,800～）",)),),
            note="平成11年分。",
        ),
        Version(
            "2007-01-01",
            {
                "brackets": rate_table(
                    [(5, 195), (10, 330), (20, 695), (23, 900), (33, 1800), (40, None)]
                )
            },
            (mof_rates("19年", ("5（～ 195）", "23（～ 900）", "40（1,800～）")),),
            note="平成19年分。",
        ),
        Version(
            "2015-01-01",
            {
                "brackets": rate_table(
                    [(5, 195), (10, 330), (20, 695), (23, 900), (33, 1800), (40, 4000), (45, None)]
                )
            },
            (
                mof_rates("27年～", ("40（～4,000）", "45（4,000～）")),
                Evidence(
                    NTA,
                    NTA_RATES,
                    "国税庁タックスアンサー No.2260「所得税の税率」の速算表",
                    (
                        "5パーセントから45パーセントの7段階",
                        "1,000円 から 1,949,000円まで 5％ 0円",
                        "40,000,000円 以上 45％ 4,796,000円",
                    ),
                ),
            ),
            note="平成27年分以後。課税所得金額は1,000円未満を切り捨てる（国税庁の速算表）。",
        ),
    ],
)

RECONSTRUCTION_SURTAX = Table(
    id="jp.reconstruction_surtax",
    place="JP",
    category="tax",
    title="復興特別所得税",
    param_units={"rate": "割合（基準所得税額に対して）"},
    versions=[
        Version(
            "2013-01-01",
            {"rate": 0.021},
            (
                Evidence(
                    NTA,
                    NTA_RATES,
                    "国税庁タックスアンサー No.2260「所得税の税率」の※2",
                    ("平成25年から令和29年までの各年分", "その年分の基準所得税額の2.1パーセント"),
                ),
            ),
            note="平成25年から令和29年までの各年分。令和9年以後の税率の引下げと防衛特別所得税は、まだ入れていない。",
        )
    ],
)

# ---------------------------------------------------------------------------
# 所得控除（給与所得控除・基礎控除）
# ---------------------------------------------------------------------------

EMPLOYMENT_INCOME_DEDUCTION = Table(
    id="jp.employment_income_deduction",
    place="JP",
    category="tax",
    title="給与所得控除",
    param_units={"deduction": "円/年（給与等の収入金額は円/年）"},
    versions=[
        Version(
            "2020-01-01",
            {
                "deduction": [
                    {"upTo": 1_625_000, "rate": 0, "amount": 550_000},
                    {"upTo": 1_800_000, "rate": 0.4, "amount": -100_000},
                    {"upTo": 3_600_000, "rate": 0.3, "amount": 80_000},
                    {"upTo": 6_600_000, "rate": 0.2, "amount": 440_000},
                    {"upTo": 8_500_000, "rate": 0.1, "amount": 1_100_000},
                    {"upTo": None, "rate": 0, "amount": 1_950_000},
                ]
            },
            (
                Evidence(
                    NTA,
                    NTA_EMPLOYMENT,
                    "国税庁タックスアンサー No.1410「給与所得控除」の令和2年分から令和6年分の表",
                    (
                        "令和2年分から令和6年分",
                        "1,625,000円まで 550,000円",
                        "収入金額×40％-100,000円",
                        "8,500,001円以上 1,950,000円（上限）",
                    ),
                ),
            ),
            note=(
                "令和2年分から令和6年分。令和元年分以前の表は、国税庁のページで確かめられないので入れていない。"
                "給与等の収入金額が660万円未満のときは、実際には所得税法別表第五で求める（ここでは表の式で計算する）。"
            ),
        ),
        Version(
            "2025-01-01",
            {
                "deduction": [
                    {"upTo": 1_900_000, "rate": 0, "amount": 650_000},
                    {"upTo": 3_600_000, "rate": 0.3, "amount": 80_000},
                    {"upTo": 6_600_000, "rate": 0.2, "amount": 440_000},
                    {"upTo": 8_500_000, "rate": 0.1, "amount": 1_100_000},
                    {"upTo": None, "rate": 0, "amount": 1_950_000},
                ]
            },
            (
                Evidence(
                    NTA,
                    NTA_EMPLOYMENT,
                    "国税庁タックスアンサー No.1410「給与所得控除」の令和7年分の表",
                    ("令和7年分", "1,900,000円まで 650,000円"),
                ),
            ),
            note="令和7年分。令和8年分・令和9年分の改正（最低額74万円）は、まだ入れていない。",
        ),
    ],
)

BASIC_DEDUCTION = Table(
    id="jp.basic_deduction",
    place="JP",
    category="tax",
    title="基礎控除（所得税）",
    param_units={"deduction": "円/年（納税者本人の合計所得金額は円/年）"},
    versions=[
        Version(
            "2019-01-01",
            {"deduction": [{"upTo": None, "rate": 0, "amount": 380_000}]},
            (
                Evidence(
                    NTA,
                    NTA_BASIC,
                    "国税庁タックスアンサー No.1199「基礎控除」の（注４）",
                    ("令和元年分以前の基礎控除の金額は、納税者本人の合計所得金額にかかわらず、一律38万円です。",),
                ),
            ),
            note="令和元年分以前は一律38万円。いつから38万円かは出典で確かめていないので、令和元年（2019年）分から入れる（それより前は制度データなし）。",
        ),
        Version(
            "2020-01-01",
            {
                "deduction": [
                    {"upTo": 24_000_000, "rate": 0, "amount": 480_000},
                    {"upTo": 24_500_000, "rate": 0, "amount": 320_000},
                    {"upTo": 25_000_000, "rate": 0, "amount": 160_000},
                    {"upTo": None, "rate": 0, "amount": 0},
                ]
            },
            (
                Evidence(
                    NTA,
                    NTA_BASIC,
                    "国税庁タックスアンサー No.1199「基礎控除」の表（令和6年分以前の列）",
                    ("令和6年分", "以前", "2,400万円超2,450万円以下", "2,500万円超", "48万円", "32万円", "16万円"),
                ),
            ),
            note="令和2年分から令和6年分。",
        ),
        Version(
            "2025-01-01",
            {
                "deduction": [
                    {"upTo": 1_320_000, "rate": 0, "amount": 950_000},
                    {"upTo": 3_360_000, "rate": 0, "amount": 880_000},
                    {"upTo": 4_890_000, "rate": 0, "amount": 680_000},
                    {"upTo": 6_550_000, "rate": 0, "amount": 630_000},
                    {"upTo": 23_500_000, "rate": 0, "amount": 580_000},
                    {"upTo": 24_000_000, "rate": 0, "amount": 480_000},
                    {"upTo": 24_500_000, "rate": 0, "amount": 320_000},
                    {"upTo": 25_000_000, "rate": 0, "amount": 160_000},
                    {"upTo": None, "rate": 0, "amount": 0},
                ]
            },
            (
                Evidence(
                    NTA,
                    NTA_BASIC,
                    "国税庁タックスアンサー No.1199「基礎控除」の表（令和7年分の列）",
                    (
                        "令和7年分",
                        "132万円以下",
                        "95万円",
                        "132万円超 336万円以下",
                        "88万円",
                        "336万円超 489万円以下",
                        "68万円",
                        "489万円超 655万円以下",
                        "63万円",
                        "655万円超2,350万円以下",
                        "58万円",
                    ),
                ),
            ),
            note="令和7年分。令和8年分以後の改正は、まだ入れていない。",
        ),
    ],
)

# ---------------------------------------------------------------------------
# 個人住民税（年度。前の年の所得に課税する）
# ---------------------------------------------------------------------------

RESIDENT_TAX = Table(
    id="jp.resident_tax",
    place="JP",
    category="tax",
    title="個人住民税の所得割の税率（標準税率）",
    param_units={"income_rate": "割合（課税所得金額は円/年）"},
    versions=[
        Version(
            "2007-04-01",
            {"income_rate": 0.1},
            (
                Evidence(
                    MIC,
                    MIC_RESIDENT_PDF,
                    "総務省「個人住民税」の資料（個人住民税の税率構造）",
                    ("（平成19年度～）", "10%比例税率化"),
                ),
                Evidence(
                    MIC,
                    MIC_RESIDENT,
                    "総務省「やさしい地方税 個人住民税」の「均等割と所得割」",
                    ("所得割の税率は、所得に対して10％（道府県民税が4％、市町村民税が6％）",),
                ),
            ),
            note="平成19年度から10％の比例税率（道府県民税4％、市町村民税6％）。均等割と調整控除は入れていない。",
        )
    ],
)

RESIDENT_BASIC_DEDUCTION = Table(
    id="jp.resident_tax_basic_deduction",
    place="JP",
    category="tax",
    title="基礎控除（個人住民税）",
    param_units={"amount": "円/年"},
    versions=[
        Version(
            "2022-04-01",
            {"amount": 430_000},
            (
                Evidence(
                    MIC,
                    MIC_RESIDENT_PDF,
                    "総務省「個人住民税」の資料（所得税と個人住民税の計算の比較、令和４年度分）",
                    ("令和４年度分", "基礎控除 最高", "43万円"),
                ),
            ),
            note="最高額43万円。令和4年度に有効だったことを確かめた版で、施行年度は出典で確かめていない（それより前は制度データなし）。",
        )
    ],
)

# ---------------------------------------------------------------------------
# 社会保険料（被保険者の負担分）
# ---------------------------------------------------------------------------


EMPLOYMENT_INSURANCE = Table(
    id="jp.employment_insurance",
    place="JP",
    category="social_insurance",
    title="雇用保険料率（一般の事業、労働者負担）",
    param_units={"worker_rate": "割合（賃金総額に対して）"},
    versions=[
        Version(
            "2015-04-01",
            {"worker_rate": 0.005},
            (
                Evidence(
                    MHLW,
                    "https://www.mhlw.go.jp/file/06-Seisakujouhou-11600000-Shokugyouanteikyoku/0000073918.pdf",
                    "厚生労働省「平成27年度 雇用保険料率表」の一般の事業",
                    ("平成 27 年度 雇用保険料率表", "一般の事業 5/1000"),
                ),
            ),
            effective_until="2016-04-01",
            note="平成27年度。平成28年度から令和2年度までは出典を確かめていない（制度データなし）。",
        ),
        Version(
            "2021-04-01",
            {"worker_rate": 0.003},
            (
                Evidence(
                    MHLW,
                    "https://www.mhlw.go.jp/content/000739455.pdf",
                    "厚生労働省「令和３年度の雇用保険料率について」の一般の事業",
                    ("令和３年度の雇用保険料率", "一般の事業 3/1,000 6/1,000"),
                ),
            ),
        ),
        Version(
            "2022-04-01",
            {"worker_rate": 0.003},
            (
                Evidence(
                    MHLW,
                    "https://www.mhlw.go.jp/content/000921550.pdf",
                    "厚生労働省「令和４年度の雇用保険料率について」の一般の事業（令和4年4月～9月）",
                    ("令和４年度の雇用保険料率", "一般の事業 3/1,000 6.5/1,000"),
                ),
            ),
        ),
        Version(
            "2022-10-01",
            {"worker_rate": 0.005},
            (
                Evidence(
                    MHLW,
                    "https://www.mhlw.go.jp/content/000921550.pdf",
                    "厚生労働省「令和４年度の雇用保険料率について」の一般の事業（令和4年10月～）",
                    ("令和４年度の雇用保険料率", "一般の事業 ５/1,000 8.5/1,000"),
                ),
            ),
        ),
        Version(
            "2023-04-01",
            {"worker_rate": 0.006},
            (
                Evidence(
                    MHLW,
                    "https://www.mhlw.go.jp/content/001050206.pdf",
                    "厚生労働省「令和５年度の雇用保険料率について」の一般の事業",
                    ("令和５年度の雇用保険料率", "一般の事業 6/1,000 9.5/1,000"),
                ),
            ),
        ),
        Version(
            "2024-04-01",
            {"worker_rate": 0.006},
            (
                Evidence(
                    MHLW,
                    "https://www.mhlw.go.jp/content/001211914.pdf",
                    "厚生労働省「令和６年度の雇用保険料率について」の一般の事業",
                    ("令和６年度の雇用保険料率", "一般の事業 6/1,000 9.5/1,000"),
                ),
            ),
        ),
        Version(
            "2025-04-01",
            {"worker_rate": 0.0055},
            (
                Evidence(
                    MHLW,
                    "https://www.mhlw.go.jp/content/001401966.pdf",
                    "厚生労働省「令和7年度の雇用保険料率について」の一般の事業",
                    ("令和７年度の雇用保険料率", "一般の事業 5.5/1,000 9/1,000"),
                ),
            ),
        ),
        Version(
            "2026-04-01",
            {"worker_rate": 0.005},
            (
                Evidence(
                    MHLW,
                    "https://www.mhlw.go.jp/content/001692566.pdf",
                    "厚生労働省「令和８年度の雇用保険料率について」の一般の事業",
                    ("令和８年度の雇用保険料率", "一般の事業 5/1,000 8.5/1,000"),
                ),
            ),
        ),
    ],
)


def welfare_pension() -> Table:
    """日本年金機構「厚生年金保険料率の変遷」の第1種（男子）の列から、1960年以後の料率の版を作る。"""
    rates_evidence = Evidence(
        NENKIN,
        NENKIN_RATES_PDF,
        "日本年金機構「厚生年金保険料率の変遷」の第1種の列（‰）",
        ("厚生年金保険料率の変遷", "第1種", "18.3％で固定されています"),
    )
    split_evidence = Evidence(
        NENKIN,
        NENKIN_PREMIUM,
        "日本年金機構「厚生年金保険の保険料」",
        ("事業主と被保険者とが半分ずつ負担します",),
    )
    bonus_evidence = Evidence(
        MHLW,
        MHLW_TOTAL_REMUNERATION,
        "厚生労働省「年金制度改正（平成12年）」の「総報酬制の導入（平成１５年４月実施）」",
        ("総報酬制の導入（平成１５年４月実施）", "賞与等を一般の保険料の賦課対象とする"),
    )
    _, text = documents.fetch(rates_evidence)
    row = re.compile(r"^(昭|平)\s*(\d+)\.\s*(\d+)\.\s*(\d+)～\s+(\S+)")
    eras = {"昭": "昭和", "平": "平成"}
    versions: list[Version] = []
    for line in text.splitlines():
        match = row.match(line.strip())
        if match is None:
            continue
        era, year_text, month, day, first = match.groups()
        year = common.era_to_year(eras[era], int(year_text))
        if year < 1960 or first.startswith("↓"):
            continue
        date = f"{year:04d}-{int(month):02d}-{int(day):02d}"
        bonus_included = date >= "2003-04-01"
        prefix = documents.normalize(line.strip())[: len(documents.normalize(f"{era}{year_text}.{month}.{day}～{first}"))]
        evidence = (
            Evidence(rates_evidence.source_id, rates_evidence.url, rates_evidence.locator,
                     (*rates_evidence.must_contain, prefix)),
            split_evidence,
            *((bonus_evidence,) if date == "2003-04-01" else ()),
        )
        versions.append(
            Version(
                date,
                {
                    "rate": round(float(first) / 1000, 5),
                    "employee_share": 0.5,
                    "bonus_included": bonus_included,
                },
                evidence,
                note=(
                    "第1種（男子）の料率。"
                    + ("平成15年4月から賞与にも同じ料率がかかる（総報酬制）。" if date == "2003-04-01" else "")
                    + ("賞与には一般の保険料率がかからない（平成7年4月からの特別保険料1%は入れていない）。" if not bonus_included else "")
                    + "労使折半は、現在の日本年金機構のページで確かめた決まりを過去の版にも使う。"
                    + "標準報酬月額の上限・下限は入れていない。"
                ),
            )
        )
    if not versions or versions[-1].params["rate"] != 0.183:
        raise SystemExit("厚生年金の料率の表を読み取れませんでした（最後の版が 183.00‰ ではない）")
    return Table(
        id="jp.welfare_pension_insurance",
        place="JP",
        category="social_insurance",
        title="厚生年金保険料率",
        param_units={
            "rate": "割合（標準報酬に対して、労使の合計）",
            "employee_share": "割合（被保険者の負担分）",
            "bonus_included": "真偽（賞与に同じ料率がかかるか）",
        },
        versions=versions,
    )


# 協会けんぽの都道府県別の料率のページ（キー → 年度）。平成23年度以前はページがない。
KYOUKAI_YEARS = {
    "h24": 2012, "h25": 2013, "h26": 2014, "h27": 2015, "h28": 2016, "h29": 2017, "h30": 2018,
    "r01": 2019, "r02": 2020, "r03": 2021, "r04": 2022, "r05": 2023, "r06": 2024, "r07": 2025,
    "r08": 2026,
}
PREFECTURE_LINE = re.compile(r"^(北海道|東京都|京都府|大阪府|.{2,3}県)$")
PERCENT = re.compile(r"^(\d+\.\d+)%$")


YEAR_LABEL = re.compile(r"^(平成|令和)\d+年度$")


def _hyogo_rate(text: str, heading: str) -> float:
    """料率のページの本文から、兵庫県のその年度（heading。例："令和7年度"）の料率（%）を読む。

    前年度と並べた表は、年度によって列の順（今年度が先か後か）が違うので、表の見出しの順で決める。
    """
    lines = [
        unicodedata.normalize("NFKC", line).replace("|", "").strip()
        for line in text.splitlines()
    ]
    lines = [line for line in lines if line]
    titles = [i for i, line in enumerate(lines) if line == f"{heading}都道府県単位保険料率"]
    order = (
        [line for line in lines[titles[0] + 1 : titles[0] + 8] if YEAR_LABEL.match(line)]
        if titles
        else []
    )
    start = lines.index("兵庫県")
    values: list[float] = []
    changed_to = False  # 平成24年度の表は「旧料率 ⇒ 新料率」
    for line in lines[start + 1 : start + 8]:
        if PREFECTURE_LINE.match(line):
            break
        percent = PERCENT.match(line)
        if percent is not None:
            values.append(float(percent.group(1)))
        elif line == "⇒":
            changed_to = True
    if changed_to and len(values) == 2:
        return values[1]
    if not values:
        raise SystemExit(f"{heading}：兵庫県の料率を読み取れませんでした")
    if len(values) == 1:
        return values[0]  # 1列の表、または据え置き
    if heading not in order:
        raise SystemExit(f"{heading}：表の見出しの年度の順を読み取れませんでした（{order}）")
    return values[order.index(heading)]


def health_insurance_hyogo() -> Table:
    split_evidence = Evidence(
        KYOUKAI,
        KYOUKAI_RATES.format(key="h24"),
        "協会けんぽ「平成24年度の都道府県単位保険料率」の注記",
        ("保険料は、労使折半ですので",),
    )
    versions: list[Version] = []
    for key, fiscal_year in KYOUKAI_YEARS.items():
        url = KYOUKAI_RATES.format(key=key)
        probe = Evidence(KYOUKAI, url, "", ())
        _, text = documents.fetch(probe)
        era = f"平成{fiscal_year - 1988}年度" if fiscal_year <= 2018 else f"令和{fiscal_year - 2018}年度"
        heading = era if fiscal_year != 2019 else "平成31年度"
        rate = _hyogo_rate(text, heading)
        march = "3月分" in unicodedata.normalize("NFKC", text)
        evidence = Evidence(
            KYOUKAI,
            url,
            f"協会けんぽ「{heading}の都道府県単位保険料率」の兵庫県",
            (f"{heading}", "兵庫県", f"{rate:.2f}%"),
        )
        versions.append(
            Version(
                f"{fiscal_year}-03-01" if march else f"{fiscal_year}-04-01",
                {"rate": round(rate / 100, 5), "employee_share": 0.5},
                (evidence, split_evidence),
                note=(
                    f"{heading}の兵庫支部の健康保険料率（介護保険料を含まない）。"
                    + ("3月分（4月納付分）から適用。" if march else "ページに適用月の記載がないので、年度の始まり（4月）からとする。")
                ),
            )
        )
    return Table(
        id="jp-28.health_insurance",
        place="JP-28",
        category="social_insurance",
        title="健康保険料率（協会けんぽ 兵庫支部）",
        param_units={
            "rate": "割合（標準報酬に対して、労使の合計）",
            "employee_share": "割合（被保険者の負担分）",
        },
        versions=versions,
    )


# ---------------------------------------------------------------------------
# 年金の受け取り額（老齢基礎年金・老齢厚生年金の報酬比例部分）
# ---------------------------------------------------------------------------

NENKIN_BASIC = "https://www.nenkin.go.jp/service/jukyu/seido/roureinenkin/jukyu-yoken/20150401-02.html"
NENKIN_HOSHUHIREI = "https://www.nenkin.go.jp/service/yougo/hagyo/hoshuhirei.html"

OLD_AGE_PENSION = Table(
    id="jp.old_age_pension",
    place="JP",
    category="social_insurance",
    title="老齢年金の年金額の計算（老齢基礎年金の満額・報酬比例部分の給付乗率）",
    param_units={
        "basic_full_amount": "円/年",
        "basic_full_months": "月",
        "accrual_rate_before_2003_04": "割合（平均標準報酬月額に対して、加入1か月あたり）",
        "accrual_rate_from_2003_04": "割合（平均標準報酬額に対して、加入1か月あたり）",
    },
    versions=[
        Version(
            "2026-04-01",
            {
                "basic_full_amount": 847_300,
                "basic_full_months": 480,
                "accrual_rate_before_2003_04": 0.007125,
                "accrual_rate_from_2003_04": 0.005481,
            },
            (
                Evidence(
                    NENKIN,
                    NENKIN_BASIC,
                    "日本年金機構「老齢基礎年金の受給要件・支給開始時期・年金額」の「年金額（令和8年4月分から）」"
                    "（計算式は画像の代替テキスト）",
                    (
                        "年金額（令和8年4月分から）",
                        "昭和31年4月2日以後生まれの方",
                        "847,300円（※）×（保険料納付月数",
                        "÷（40年（加入可能年数）×12月）",
                    ),
                ),
                Evidence(
                    NENKIN,
                    NENKIN_HOSHUHIREI,
                    "日本年金機構「年金用語集 報酬比例部分」（計算式は画像の代替テキスト）",
                    (
                        "平均標準報酬月額（※2）×（7.125（※4）÷1000）×平成15年3月までの加入期間の月数",
                        "平均標準報酬月額（※3）×（5.481（※4）÷1000）×平成15年4月以降の加入期間の月数",
                        "昭和21年4月1日以前に生まれた方については、給付乗率が異なります。",
                    ),
                ),
            ),
            note=(
                "令和8年4月分からの額（昭和31年4月2日以後生まれ）と、本来水準の給付乗率。"
                "それより前の年度の満額は入れていない（制度データなし）。再評価率、従前額保障、経過的加算、"
                "加給年金、マクロ経済スライドは入れていない。"
            ),
        )
    ],
)


# ---------------------------------------------------------------------------


def _verify_versions(table: Table, known: set[str]) -> dict[str, Any]:
    versions_json: list[dict[str, Any]] = []
    for version in table.versions:
        label = f"{table.id} {version.effective_from}"
        refs = [documents.verify(evidence, known, label) for evidence in version.evidence]
        entry: dict[str, Any] = {"effectiveFrom": version.effective_from}
        if version.effective_until is not None:
            entry["effectiveUntil"] = version.effective_until
        entry["params"] = version.params
        entry["sources"] = refs
        if version.note is not None:
            entry["note"] = version.note
        versions_json.append(entry)
    return {
        "id": table.id,
        "place": table.place,
        "category": table.category,
        "title": table.title,
        "paramUnits": table.param_units,
        "versions": versions_json,
    }


def _path(table: Table) -> pathlib.Path:
    place_prefix, name = table.id.split(".", 1)
    return common.series_dir(place_prefix) / "rules" / f"{name}.json"


def main() -> int:
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[attr-defined]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="保存済みの文書を使わずに取り直す")
    args = parser.parse_args()
    common.set_refresh(args.refresh)
    registry = json.loads(common.SOURCES_JSON.read_text(encoding="utf-8"))
    known = {record["id"] for record in registry["sources"]}

    tables = [
        INCOME_TAX,
        RECONSTRUCTION_SURTAX,
        EMPLOYMENT_INCOME_DEDUCTION,
        BASIC_DEDUCTION,
        RESIDENT_TAX,
        RESIDENT_BASIC_DEDUCTION,
        EMPLOYMENT_INSURANCE,
        welfare_pension(),
        health_insurance_hyogo(),
        OLD_AGE_PENSION,
    ]
    for table in tables:
        path = _path(table)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(
            json.dumps(_verify_versions(table, known), ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
            newline="\n",
        )
        print(f"書き出し: {path.relative_to(common.ROOT)}（{len(table.versions)}版）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

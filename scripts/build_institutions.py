"""年度別の制度（税・社会保険）を data/countries/jp/rules/ と data/regions/<地域>/rules/ に書き出す（P4）。

形は packages/schema の InstitutionRuleTableSchema（CLAUDE.md 5.4）。出典の文書（HTML・PDF）は実際に取得して
data/raw/ に保存し、値の根拠になる言葉が本文にあることを確かめてから書き出す（ルール1）。確かめられなければ止まる。
厚生年金と協会けんぽ（兵庫支部・大阪支部）の料率は、文書の表から読み取る。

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


def _prefecture_rate(text: str, heading: str, prefecture: str) -> float:
    """料率のページの本文から、都道府県（prefecture）のその年度（heading。例："令和7年度"）の料率（%）を読む。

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
    # 「北海道」はページの上のメニューにもあるので、すぐ後ろに料率がある行を使う
    start = next(
        (i for i, line in enumerate(lines[:-1]) if line == prefecture and PERCENT.match(lines[i + 1])),
        lines.index(prefecture),
    )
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
        raise SystemExit(f"{heading}：{prefecture}の料率を読み取れませんでした")
    if len(values) == 1:
        return values[0]  # 1列の表、または据え置き
    if heading not in order:
        raise SystemExit(f"{heading}：表の見出しの年度の順を読み取れませんでした（{order}）")
    return values[order.index(heading)]


def health_insurance(pref: str) -> Table:
    """協会けんぽの都道府県の支部の保険料率。"""
    prefecture = common.PREFECTURES[pref]
    branch = f"{prefecture if prefecture == '北海道' else prefecture[:-1]}支部"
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
        rate = _prefecture_rate(text, heading, prefecture)
        march = "3月分" in unicodedata.normalize("NFKC", text)
        evidence = Evidence(
            KYOUKAI,
            url,
            f"協会けんぽ「{heading}の都道府県単位保険料率」の{prefecture}",
            (f"{heading}", prefecture, f"{rate:.2f}%"),
        )
        versions.append(
            Version(
                f"{fiscal_year}-03-01" if march else f"{fiscal_year}-04-01",
                {"rate": round(rate / 100, 5), "employee_share": 0.5},
                (evidence, split_evidence),
                note=(
                    f"{heading}の{branch}の健康保険料率（介護保険料を含まない）。"
                    + ("3月分（4月納付分）から適用。" if march else "ページに適用月の記載がないので、年度の始まり（4月）からとする。")
                ),
            )
        )
    return Table(
        id=f"jp-{pref}.health_insurance",
        place=f"JP-{pref}",
        category="social_insurance",
        title=f"健康保険料率（協会けんぽ {branch}）",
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
NAGANO = "jp-nagano-city-pension-amounts"
NAGANO_PENSION_PDF = "https://www.city.nagano.nagano.jp/documents/3703/757937_1.pdf"
MHLW_LECTURE_PDF = "https://www.mhlw.go.jp/content/12500000/001556528.pdf"
MHLW_PENSION_HISTORY = "https://www.mhlw.go.jp/stf/nenkin_shikumi_04.html"
NENKIN_COHORT_PDF = (
    "https://www.nenkin.go.jp/service/jukyu/seido/kyotsu/nenkingaku/20150401-02.files/0000019814KmCqXw7ELY.pdf"
)

# 老齢基礎年金の満額（円/年）。前の年度と同じ額だった年度は書かない。(適用開始, 額, 長野市の表の「年・月」)
BASIC_FULL_AMOUNTS: tuple[tuple[str, int, str], ...] = (
    ("1986-04-01", 622_800, "61・4"),
    ("1987-04-01", 626_500, "62・4"),
    ("1988-04-01", 627_200, "63・4"),
    ("1989-04-01", 666_000, "元・4"),
    ("1990-04-01", 681_300, "2・4"),
    ("1991-04-01", 702_000, "3・4"),
    ("1992-04-01", 725_300, "4・4"),
    ("1993-04-01", 737_300, "5・4"),
    ("1994-04-01", 747_300, "6・4"),
    ("1994-10-01", 780_000, "6・10"),
    ("1995-04-01", 785_500, "7・4"),
    ("1998-04-01", 799_500, "10・4"),
    ("1999-04-01", 804_200, "11・4"),
    ("2003-04-01", 797_000, "15・4"),
    ("2004-04-01", 794_500, "16・4"),
    ("2006-04-01", 792_100, "18・4"),
    ("2011-04-01", 788_900, "23・4"),
    ("2012-04-01", 786_500, "24・4"),
    ("2013-10-01", 778_500, "25・10"),
    ("2014-04-01", 772_800, "26・4"),
    ("2015-04-01", 780_100, "27・4"),
    ("2017-04-01", 779_300, "29.4"),
    ("2019-04-01", 780_100, "31.4"),
    ("2020-04-01", 781_700, "2.4"),
    ("2021-04-01", 780_900, "3.4"),
    ("2022-04-01", 777_800, "4.4"),
)
# 2023〜2025年度は厚生労働省の資料の表（令和5.4〜・令和6.4〜・令和7.4〜）
BASIC_FULL_AMOUNTS_MHLW: tuple[tuple[str, int], ...] = (
    ("2023-04-01", 795_000),
    ("2024-04-01", 816_000),
    ("2025-04-01", 831_700),
)


def old_age_pension() -> Table:
    """老齢基礎年金の満額（年度別）。加入可能年数と給付乗率は生年月日で決まるので別の表（下）にする。"""
    # 報酬比例部分は、平成12年改正の前（2000年3月分まで）は引き下げる前の乗率で計算する
    versions = [
        Version(
            effective,
            {"basic_full_amount": amount, "accrual_rates_before_2000_reform": effective < "2000-04-01"},
            (
                Evidence(
                    NAGANO,
                    NAGANO_PENSION_PDF,
                    "長野市の国民年金の資料「拠出年金額の推移」の「老齢基礎」",
                    ("拠出年金額の推移", "国民年金法改正", f"{label}{amount:,}"),
                ),
            ),
        )
        for effective, amount, label in BASIC_FULL_AMOUNTS
    ]
    reform = Version(
        "2000-04-01",
        {"basic_full_amount": 804_200, "accrual_rates_before_2000_reform": False},
        (
            Evidence(
                NAGANO,
                NAGANO_PENSION_PDF,
                "長野市の国民年金の資料「拠出年金額の推移」の「老齢基礎」（平成11年4月と12年4月は同じ額）",
                ("拠出年金額の推移", "12・4804,200"),
            ),
            Evidence(
                MHLW,
                MHLW_PENSION_HISTORY,
                "厚生労働省「日本の公的年金は「2階建て」：公的年金制度の歩み」の平成12(2000)年改正",
                ("平成12(2000)年改正", "将来の厚生年金(報酬比例部分)の額を5%程度適正化した"),
            ),
        ),
        note="平成12年改正で、報酬比例部分の給付乗率が5％引き下げられた（満額は前の年度と同じ）。",
    )
    versions.append(reform)
    versions.extend(
        Version(
            effective,
            {"basic_full_amount": amount, "accrual_rates_before_2000_reform": False},
            (
                Evidence(
                    MHLW,
                    MHLW_LECTURE_PDF,
                    "厚生労働省の年金の手続きの資料「老齢基礎年金」の年額の表（満額）",
                    ("老齢基礎年金", f"{amount:,}円(満額)"),
                ),
            ),
        )
        for effective, amount in BASIC_FULL_AMOUNTS_MHLW
    )
    versions.append(
        Version(
            "2026-04-01",
            {"basic_full_amount": 847_300, "accrual_rates_before_2000_reform": False},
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
                    ),
                ),
            ),
        )
    )
    versions.sort(key=lambda version: version.effective_from)
    note = (
        "その年度に新しく受け取り始める人の満額。2023年度からは、受け取り始めたあとの年齢で額が少し違うが、"
        "新しく受け取り始める人の額を全員に使う（簡略化）。"
    )
    for version in versions:
        if version.effective_from >= "2023-04-01":
            object.__setattr__(version, "note", note)
    return Table(
        id="jp.old_age_pension",
        place="JP",
        category="social_insurance",
        title="老齢基礎年金の満額と、報酬比例部分の給付乗率が引き下げ前か後か",
        param_units={
            "basic_full_amount": "円/年",
            "accrual_rates_before_2000_reform": "true：平成12年改正で引き下げる前の給付乗率で計算する",
        },
        versions=versions,
    )


# 生年月日ごとの経過措置。(生年の4月2日から, 加入可能年数, 旧乗率, 新乗率, 総報酬制後の新乗率)。乗率は1000分の
PENSION_COHORTS: tuple[tuple[int, int, float, float, float], ...] = (
    (1926, 25, 10.00, 9.500, 7.308),
    (1927, 26, 9.86, 9.367, 7.205),
    (1928, 27, 9.72, 9.234, 7.103),
    (1929, 28, 9.58, 9.101, 7.001),
    (1930, 29, 9.44, 8.968, 6.898),
    (1931, 30, 9.31, 8.845, 6.804),
    (1932, 31, 9.17, 8.712, 6.702),
    (1933, 32, 9.04, 8.588, 6.606),
    (1934, 33, 8.91, 8.465, 6.512),
    (1935, 34, 8.79, 8.351, 6.424),
    (1936, 35, 8.66, 8.227, 6.328),
    (1937, 36, 8.54, 8.113, 6.241),
    (1938, 37, 8.41, 7.990, 6.146),
    (1939, 38, 8.29, 7.876, 6.058),
    (1940, 39, 8.18, 7.771, 5.978),
    (1941, 40, 8.06, 7.657, 5.890),
    (1942, 40, 7.94, 7.543, 5.802),
    (1943, 40, 7.83, 7.439, 5.722),
    (1944, 40, 7.72, 7.334, 5.642),
    (1945, 40, 7.61, 7.230, 5.562),
    (1946, 40, 7.50, 7.125, 5.481),
)


def _era_date(year: int, month_day: str) -> str:
    era = f"大正{year - 1911}" if year == 1926 and month_day == "4月2日" else f"昭和{year - 1925}"
    return f"{era}年{month_day}"


def old_age_pension_birth_cohort() -> Table:
    """老齢年金の計算の、生年月日による経過措置。版の effectiveFrom は「この日以後に生まれた人」。"""
    versions = []
    for year, years_possible, old, new, total in PENSION_COHORTS:
        # 表の行：「昭和2年4月2日～昭和3年4月1日 … 9.86 9.367 7.205」。加入可能年数は40年以後「〃」になる
        rates = (f"{old:.2f}{new:.3f}{total:.3f}",)
        years_text = (f"{years_possible}年",) if years_possible < 40 else ()
        versions.append(
            Version(
                f"{year}-04-02",
                {
                    "basic_full_months": years_possible * 12,
                    "accrual_rate_before_2003_04_old": round(old / 1000, 6),
                    "accrual_rate_before_2003_04": round(new / 1000, 6),
                    "accrual_rate_from_2003_04": round(total / 1000, 6),
                },
                (
                    Evidence(
                        NENKIN,
                        NENKIN_COHORT_PDF,
                        "日本年金機構「年金給付の経過措置一覧（平成25年10月分から）」",
                        (f"{_era_date(year, '4月2日')}~{_era_date(year + 1, '4月1日')}", *years_text, *rates),
                    ),
                ),
                note=(
                    "昭和21年4月2日以後に生まれた人は、みなこの乗率。" if year == 1946 else None
                ),
            )
        )
    return Table(
        id="jp.old_age_pension_birth_cohort",
        place="JP",
        category="social_insurance",
        title="老齢年金の計算の経過措置（生年月日別の加入可能年数と給付乗率）",
        param_units={
            "basic_full_months": "月（満額になる納付月数。加入可能年数×12）",
            "accrual_rate_before_2003_04_old": "割合（2003年3月までの加入1か月あたり。平成12年改正の前の乗率）",
            "accrual_rate_before_2003_04": "割合（2003年3月までの加入1か月あたり）",
            "accrual_rate_from_2003_04": "割合（2003年4月からの加入1か月あたり）",
        },
        versions=versions,
    )


# ---------------------------------------------------------------------------
# 住宅ローン控除（新築の住宅。居住年別。P5）
# ---------------------------------------------------------------------------
# 版の effectiveFrom は「その日以後に住み始めた人」に使う版（居住年の版。控除の期間中は住み始めた年の版が続く）。
# 控除額は、年末残高（balance_cap までに抑えた額）を phase_N の区分表にあてはめて求める
# （rate × 残高 ＋ amount）。「1,000万円以下の部分×1.5％＋…」のように部分ごとに率を変える式は、
# 同じ値になる区分表の形に直して入れている（例：1,000万円超2,000万円以下は 1%×残高＋5万円）。

FISCAL_HISTORY = "jp-mof-fiscal-history"
NTA_DEDUCTION = "jp-nta-housing-loan-deduction"
MLIT_WEB = "jp-mlit-website"

HEISEI_1_7 = "https://www.mof.go.jp/pri/publication/policy_history/series/h1-12/4_2_3.pdf"
HEISEI_7_12 = "https://www.mof.go.jp/pri/publication/policy_history/series/h1-12/4_3_3.pdf"
MLIT_DEDUCTION_HISTORY = "https://www.mlit.go.jp/policy/shingikai/content/001764617.pdf"
NTA_2002 = "https://www.nta.go.jp/law/joho-zeikaishaku/shotoku/shinkoku/021122/pdf/14.pdf"
NTA_2008 = "https://www.nta.go.jp/law/joho-zeikaishaku/shotoku/shinkoku/081219/pdf/02.pdf"
NTA_2009 = "https://www.nta.go.jp/law/joho-zeikaishaku/shotoku/shinkoku/090400/pdf/shiryo01.pdf"
NTA_2013 = "https://www.nta.go.jp/law/joho-zeikaishaku/shotoku/shinkoku/131022/pdf/01.pdf"
NTA_NENCHO_2023 = "https://www.nta.go.jp/publication/pamph/gensen/nencho2023/pdf/10.pdf"
NTA_NENCHO_2025 = "https://www.nta.go.jp/publication/pamph/gensen/nencho2025/pdf/108.pdf"
NTA_TA_1211_1 = "https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1211-1.htm"
NTA_TA_1212 = "https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1212.htm"
NTA_TA_1213 = "https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1213.htm"
MIC_HOUSING_LOAN = "https://www.soumu.go.jp/main_sosiki/jichi_zeisei/czaisei/czaisei_seido/090929.html"


def fiscal_history(url: str, locator: str, phrases: tuple[str, ...]) -> Evidence:
    """財務省『平成財政史』の PDF。フォントに文字の対応表がないので CID から文字に戻して照合する。
    戻した文字では「㎡」が「N2」になり、隣の字が入れ替わることがある（根拠の言葉もその形で書く）。"""
    return Evidence(FISCAL_HISTORY, url, locator, phrases, pdf_font="adobe_japan1_jis")


def flat(rate_percent: float) -> list[dict[str, Any]]:
    """残高 × 率（区分なし）。"""
    return [{"upTo": None, "rate": round(rate_percent / 100, 5), "amount": 0}]


def tiers(rows: list[tuple[float | None, float, float]]) -> list[dict[str, Any]]:
    """[(上限の万円 or None, 率%, 足す万円)] → 区分表（AmountBracket）。"""
    return [
        {"upTo": None if limit is None else man(limit), "rate": round(rate / 100, 5), "amount": man(add)}
        for limit, rate, add in rows
    ]


# 1991〜1992年：2,000万円以下の部分×1％ ＋ 2,000万円超3,000万円以下の部分×0.5％
TIERS_1991 = tiers([(2000, 1, 0), (None, 0.5, 10)])
# 1993〜1996年の当初2年：1,000万円以下×1.5％、1,000万〜2,000万円×1.0％、2,000万〜3,000万円×0.5％
TIERS_1993_FIRST = tiers([(1000, 1.5, 0), (2000, 1, 5), (None, 0.5, 15)])
# 1997〜1998年：1〜3年目（2％／1％＋10万円／0.5％＋20万円）、4〜6年目（1％／0.5％＋10万円）
TIERS_1997_FIRST = tiers([(1000, 2, 0), (2000, 1, 10), (None, 0.5, 20)])
TIERS_1997_LATER = tiers([(2000, 1, 0), (None, 0.5, 10)])

HOUSING_LOAN_DEDUCTION_UNITS = {
    "deduction_years": "年（控除を受けられる年数）",
    "phase_1_years": "年",
    "phase_1": "区分表（年末残高（円）→ 控除額（円/年））",
    "phase_2_years": "年",
    "phase_2": "区分表（年末残高（円）→ 控除額（円/年））",
    "phase_3_years": "年",
    "phase_3": "区分表（年末残高（円）→ 控除額（円/年））",
    "phase_1_certified": "区分表（認定住宅の1期目。年末残高（円）→ 控除額（円/年））",
    "balance_cap": "円（年末残高の上限。その他の住宅）",
    "balance_cap_certified": "円（認定長期優良住宅・認定低炭素住宅）",
    "balance_cap_zeh": "円（ZEH水準省エネ住宅）",
    "balance_cap_energy_efficient": "円（省エネ基準適合住宅）",
    "family_balance_cap_certified": "円（子育て世帯・若者夫婦世帯の認定住宅）",
    "family_balance_cap_zeh": "円（子育て世帯・若者夫婦世帯の ZEH 水準省エネ住宅）",
    "family_balance_cap_energy_efficient": "円（子育て世帯・若者夫婦世帯の省エネ基準適合住宅）",
    "family_child_age_below": "歳（この年齢未満の子がいる世帯）",
    "family_spouse_age_below": "歳（夫婦のどちらかがこの年齢未満の世帯）",
    "public_loan_weight": "割合（公的機関からの借入金を残高に算入する割合）",
    "income_limit": "円/年（合計所得金額の上限。超える年は控除なし）",
    "floor_area_min": "㎡（床面積の下限）",
    "floor_area_max": "㎡（床面積の上限）",
    "price_limit_phase": "期（この期は、住宅の対価の額による上限もかかる）",
    "price_limit_rate": "割合（（対価の額－消費税額）×この率÷price_limit_divisor が上限）",
    "price_limit_divisor": "数",
    "consumption_tax_rate": "割合（対価の額から消費税額を除くときの税率）",
    "resident_tax_rate": "割合（所得税から引ききれない額を、課税総所得金額等のこの割合まで住民税から引く）",
    "resident_tax_cap": "円/年（住民税から引ける額の上限）",
}

_HEISEI_1_7_P16 = "財務省『平成財政史―平成元～12年度』第4巻 第2章 第3節 2「住宅税制」（本の298ページ）"
_HEISEI_1_7_P17 = "財務省『平成財政史―平成元～12年度』第4巻 第2章 第3節 2「住宅税制」（本の299ページ）"
_HEISEI_1_7_P18 = "財務省『平成財政史―平成元～12年度』第4巻 第2章 第3節 表2-3-4（本の300ページ）"
_HEISEI_1_7_P19 = "財務省『平成財政史―平成元～12年度』第4巻 第2章 第3節 2「住宅税制」（本の301ページ）"
_HEISEI_1_7_P20 = "財務省『平成財政史―平成元～12年度』第4巻 第2章 第3節 2「住宅税制」の注4（本の302ページ）"

_BEFORE_1988 = fiscal_history(
    HEISEI_1_7,
    f"{_HEISEI_1_7_P16}、{_HEISEI_1_7_P20}",
    (
        "控除が認められるローンの上限は2000万円",
        # 昭和63年度改正より前：公的金融機関のローンは半額だけ算入、所得要件1000万円、床面積の上限200㎡
        "これまでは半額しか算入が認められなかった",
        "所得要件が1000万円",
        "の上限（200N2）が撤廃された",
        # 戻した文字で「居住開始後3年」が「居住開3後始 年」になっている
        "昭和62年度税制改正で住宅居住開3後始 年から 5 年に延",
    ),
)
_CREATED_1986 = Evidence(
    MLIT_WEB,
    MLIT_DEDUCTION_HISTORY,
    "国土交通省 審議会資料「住宅ローン減税の主な改正経緯」（3ページ）",
    ("昭和61年度改正 住宅取得促進税制の創設", "住宅ローン残高の一定割合を控除する制度として再編"),
)

HOUSING_LOAN_DEDUCTION = Table(
    id="jp.housing_loan_deduction",
    place="JP",
    category="housing_loan_deduction",
    title="住宅ローン控除（住宅取得促進税制・住宅借入金等特別控除。新築住宅、居住年別）",
    param_units=HOUSING_LOAN_DEDUCTION_UNITS,
    versions=[
        Version(
            "1986-01-01",
            {
                "deduction_years": 3,
                "phase_1_years": 3,
                "phase_1": flat(1),
                "balance_cap": man(2000),
                "public_loan_weight": 0.5,
                "income_limit": man(1000),
                "floor_area_max": 200,
            },
            (_CREATED_1986, _BEFORE_1988),
            note=(
                "昭和61年度改正で創設された住宅取得促進税制（控除期間3年）。施行日（どの日以後の居住から）は"
                "出典で確かめられないので、1986年1月1日とした。床面積の下限は出典にないので入れていない。"
                "所得要件は当時「年所得」。所得税だけ（住民税への繰り越しはない）。"
            ),
        ),
        Version(
            "1987-01-01",
            {
                "deduction_years": 5,
                "phase_1_years": 5,
                "phase_1": flat(1),
                "balance_cap": man(2000),
                "public_loan_weight": 0.5,
                "income_limit": man(1000),
                "floor_area_max": 200,
            },
            (_BEFORE_1988,),
            note="昭和62年度改正で控除期間を3年から5年に延長。施行日は出典で確かめられないので、1987年1月1日とした。",
        ),
        Version(
            "1988-01-01",
            {
                "deduction_years": 5,
                "phase_1_years": 5,
                "phase_1": flat(1),
                "balance_cap": man(2000),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 40,
            },
            (
                fiscal_history(
                    HEISEI_1_7,
                    _HEISEI_1_7_P16,
                    (
                        "控除が認められるローンの上限は2000万円",
                        "購入住宅の床面積が40N2以上",
                        "から3000万円に大きく引き上げられた",
                        "の上限（200N2）が撤廃された",
                    ),
                ),
            ),
            note=(
                "昭和63年度改正：公的金融機関（住宅金融公庫など）のローンも全額を算入、所得要件を3000万円に、"
                "床面積の上限を撤廃。施行日は出典で確かめられないので、1988年1月1日とした。"
            ),
        ),
        Version(
            "1990-01-01",
            {
                "deduction_years": 6,
                "phase_1_years": 6,
                "phase_1": flat(1),
                "balance_cap": man(2000),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 40,
            },
            (
                fiscal_history(
                    HEISEI_1_7,
                    _HEISEI_1_7_P16,
                    ("年間から 6 年間に延長された", "購入住宅の床面積が40N2以上"),
                ),
            ),
            note="平成2年度改正で控除期間を6年に延長。施行日は出典で確かめられないので、1990年1月1日とした。",
        ),
        Version(
            "1991-01-01",
            {
                "deduction_years": 6,
                "phase_1_years": 6,
                "phase_1": TIERS_1991,
                "balance_cap": man(3000),
                "public_loan_weight": 1.0,
                "income_limit": man(2000),
                "floor_area_min": 40,
                "floor_area_max": 220,
            },
            (
                fiscal_history(
                    HEISEI_1_7,
                    _HEISEI_1_7_P17,
                    (
                        "2000万円超から3000万円までの部分で",
                        "新たに0.5％の税額",
                        "所得要件は3000万円から2000万円に引き下げ",
                        "上限も220N2に設定した",
                    ),
                ),
            ),
            note="平成3年度改正。施行日は出典で確かめられないので、1991年1月1日とした。",
        ),
        Version(
            "1993-01-01",
            {
                "deduction_years": 6,
                "phase_1_years": 2,
                "phase_1": TIERS_1993_FIRST,
                "phase_2_years": 4,
                "phase_2": TIERS_1991,
                "balance_cap": man(3000),
                "public_loan_weight": 1.0,
                "income_limit": man(2000),
                "floor_area_min": 50,
                "floor_area_max": 240,
            },
            (
                fiscal_history(
                    HEISEI_1_7,
                    _HEISEI_1_7_P18,
                    (
                        "のうち当初の 2 年間",
                        "・1,000万円以下の部分×1.5％",
                        "＊最大控除額は30万円",
                        "のうち残りの 4 年間",
                        "＊最大控除額は25万円",
                        "床面積要件の下限引上げ（40N2→50N2）は平成 5 年度改正で施実された",
                    ),
                ),
                fiscal_history(
                    HEISEI_1_7,
                    _HEISEI_1_7_P17,
                    ("上限を220N2から240N2に拡充",),
                ),
            ),
            note=(
                "平成5年の総合経済対策（当初2年の控除の上乗せ）と平成5年度改正（床面積50〜240㎡）。"
                "施行日は出典で確かめられないので、1993年1月1日とした。"
            ),
        ),
        Version(
            "1994-01-01",
            {
                "deduction_years": 6,
                "phase_1_years": 2,
                "phase_1": TIERS_1993_FIRST,
                "phase_2_years": 4,
                "phase_2": TIERS_1991,
                "balance_cap": man(3000),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 50,
                "floor_area_max": 240,
            },
            (fiscal_history(HEISEI_1_7, _HEISEI_1_7_P19, ("ら再び3000万円に戻されるにとどまり",)),),
            note=(
                "平成6年度改正で所得要件を3000万円に戻した。施行日は出典で確かめられないので、1994年1月1日とした。"
                "控除の期間中の所得要件は、住み始めた年の版を使い続ける（簡略化）。"
            ),
        ),
        Version(
            "1995-01-01",
            {
                "deduction_years": 6,
                "phase_1_years": 2,
                "phase_1": TIERS_1993_FIRST,
                "phase_2_years": 4,
                "phase_2": TIERS_1991,
                "balance_cap": man(3000),
                "public_loan_weight": 1.0,
                "income_limit": man(2000),
                "floor_area_min": 50,
                "floor_area_max": 240,
            },
            (fiscal_history(HEISEI_1_7, _HEISEI_1_7_P19, ("2000万円に引き下げられた。",)),),
            note="平成7年度改正で所得要件を再び2000万円に。施行日は出典で確かめられないので、1995年1月1日とした。",
        ),
        Version(
            "1997-01-01",
            {
                "deduction_years": 6,
                "phase_1_years": 3,
                "phase_1": TIERS_1997_FIRST,
                "phase_2_years": 3,
                "phase_2": TIERS_1997_LATER,
                "balance_cap": man(3000),
                "public_loan_weight": 1.0,
                "income_limit": man(2000),
                "floor_area_min": 50,
                "floor_area_max": 240,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_2002,
                    "国税庁 情報（平成14年11月）「第２ 住宅借入金(取得)等特別控除の変遷」（1ページ）",
                    (
                        "平成９年１月１日から 平成９年12月31日まで",
                        "a 1年目から3年目まで",
                        "×0.5％＋20万円",
                        "b 4年目から6年目まで",
                        "×0.5％＋10万円",
                        "(最高 3,000万円)",
                        "240㎡ 以下",
                    ),
                ),
            ),
        ),
        Version(
            "1998-01-01",
            {
                "deduction_years": 6,
                "phase_1_years": 3,
                "phase_1": TIERS_1997_FIRST,
                "phase_2_years": 3,
                "phase_2": TIERS_1997_LATER,
                "balance_cap": man(3000),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 50,
                "floor_area_max": 240,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_2002,
                    "国税庁 情報（平成14年11月）「第２ 住宅借入金(取得)等特別控除の変遷」（1ページ）",
                    ("平成10年１月１日から 平成10年12月31日まで", "3,000万円 以下"),
                ),
                fiscal_history(
                    HEISEI_7_12,
                    "財務省『平成財政史―平成元～12年度』第4巻 第3章 第3節 3「住宅税制」（本の624ページ）",
                    ("の所得要件が2000万円から3000万円に引き上げられたが",),
                ),
            ),
        ),
        Version(
            "1999-01-01",
            {
                "deduction_years": 15,
                "phase_1_years": 6,
                "phase_1": flat(1),
                "phase_2_years": 5,
                "phase_2": flat(0.75),
                "phase_3_years": 4,
                "phase_3": flat(0.5),
                "balance_cap": man(5000),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 50,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_2008,
                    "国税庁 情報（平成20年12月）「第２ (特定増改築等)住宅借入金等特別控除の居住年別控除額表」（1ページ）",
                    (
                        "平成11年１月１日から 平成13年６月30日まで",
                        "Ａ １年目から６年目まで",
                        "Ｂ ７年目から11年目まで",
                        "Ｃ 12年目から15年目まで",
                        "（最高5,000万円）",
                        "50㎡以上",
                    ),
                ),
            ),
            note="住民税への経過措置（1999〜2006年に住み始めた人）は計算式を確かめられないので入れていない（data/TODO.md）。",
        ),
        Version(
            "2001-07-01",
            {
                "deduction_years": 10,
                "phase_1_years": 10,
                "phase_1": flat(1),
                "balance_cap": man(5000),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 50,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_2008,
                    "国税庁 情報（平成20年12月）「第２ (特定増改築等)住宅借入金等特別控除の居住年別控除額表」（1ページ）",
                    ("平成13年７月１日から 平成16年12月31日まで", "１年目から10年目まで"),
                ),
            ),
            note="住民税への経過措置は入れていない（data/TODO.md）。",
        ),
        Version(
            "2005-01-01",
            {
                "deduction_years": 10,
                "phase_1_years": 8,
                "phase_1": flat(1),
                "phase_2_years": 2,
                "phase_2": flat(0.5),
                "balance_cap": man(4000),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 50,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_2008,
                    "国税庁 情報（平成20年12月）「第２ (特定増改築等)住宅借入金等特別控除の居住年別控除額表」（1ページ）",
                    ("平成17年 Ａ １年目から８年目まで", "Ｂ ９年目及び10年目", "（最高4,000万円）"),
                ),
            ),
            note="住民税への経過措置は入れていない（data/TODO.md）。",
        ),
        Version(
            "2006-01-01",
            {
                "deduction_years": 10,
                "phase_1_years": 7,
                "phase_1": flat(1),
                "phase_2_years": 3,
                "phase_2": flat(0.5),
                "balance_cap": man(3000),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 50,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_2008,
                    "国税庁 情報（平成20年12月）「第２ (特定増改築等)住宅借入金等特別控除の居住年別控除額表」（1ページ）",
                    ("平成18年 Ａ １年目から７年目まで", "Ｂ ８年目から10年目まで", "（最高3,000万円）"),
                ),
            ),
            note="住民税への経過措置は入れていない（data/TODO.md）。",
        ),
        Version(
            "2007-01-01",
            {
                "deduction_years": 10,
                "phase_1_years": 6,
                "phase_1": flat(1),
                "phase_2_years": 4,
                "phase_2": flat(0.5),
                "balance_cap": man(2500),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 50,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_2009,
                    "国税庁 情報（平成21年4月）資料1「住宅税制一覧表」",
                    ("19年分 控除率：Ａ×１％ 控除率：Ａ×0.5％", "～28年分 限度額：25万円 限度額：12万5千円"),
                ),
            ),
            note="10年の本則（控除期間15年の特例は選べない簡略化）。",
        ),
        Version(
            "2008-01-01",
            {
                "deduction_years": 10,
                "phase_1_years": 6,
                "phase_1": flat(1),
                "phase_2_years": 4,
                "phase_2": flat(0.5),
                "balance_cap": man(2000),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 50,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_2009,
                    "国税庁 情報（平成21年4月）資料1「住宅税制一覧表」",
                    ("20年分 控除率：Ａ×１％ 控除率：Ａ×0.5％", "～29年分 限度額：20万円 限度額：10万円"),
                ),
            ),
            note="10年の本則（控除期間15年の特例は選べない簡略化）。1〜6年目が1％であることは2007年と同じ（国税庁の居住年別控除額表）。",
        ),
        Version(
            "2009-01-01",
            {
                "deduction_years": 10,
                "phase_1_years": 10,
                "phase_1": flat(1),
                "phase_1_certified": flat(1.2),
                "balance_cap": man(5000),
                "balance_cap_certified": man(5000),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 50,
                "resident_tax_rate": 0.05,
                "resident_tax_cap": 97_500,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_2009,
                    "国税庁 情報（平成21年4月）資料1「住宅税制一覧表」",
                    ("～30年分 限度額：50万円", "控除率：Ａ×1.2％", "～30年分 限度額：60万円"),
                ),
                Evidence(
                    MIC,
                    MIC_HOUSING_LOAN,
                    "総務省「個人住民税の住宅ローン控除がうけられる場合があります」",
                    ("前年分の所得税の課税総所得金額等の5％(97,500円を限度)(B)",),
                ),
            ),
            note="認定長期優良住宅は2009年6月4日以後の居住から。年ターンの決まり（7月1日の版）でその年は認定住宅も使えるとする。",
        ),
        Version(
            "2011-01-01",
            {
                "deduction_years": 10,
                "phase_1_years": 10,
                "phase_1": flat(1),
                "phase_1_certified": flat(1.2),
                "balance_cap": man(4000),
                "balance_cap_certified": man(5000),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 50,
                "resident_tax_rate": 0.05,
                "resident_tax_cap": 97_500,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_2009,
                    "国税庁 情報（平成21年4月）資料1「住宅税制一覧表」",
                    ("～32年分 限度額：40万円", "～32年分 限度額：60万円"),
                ),
                Evidence(
                    MIC,
                    MIC_HOUSING_LOAN,
                    "総務省「個人住民税の住宅ローン控除がうけられる場合があります」",
                    ("前年分の所得税の課税総所得金額等の5％(97,500円を限度)(B)",),
                ),
            ),
        ),
        Version(
            "2012-01-01",
            {
                "deduction_years": 10,
                "phase_1_years": 10,
                "phase_1": flat(1),
                "balance_cap": man(3000),
                "balance_cap_certified": man(4000),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 50,
                "resident_tax_rate": 0.05,
                "resident_tax_cap": 97_500,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_2009,
                    "国税庁 情報（平成21年4月）資料1「住宅税制一覧表」",
                    ("～33年分 限度額：30万円", "～33年分 限度額：40万円"),
                ),
                Evidence(
                    MIC,
                    MIC_HOUSING_LOAN,
                    "総務省「個人住民税の住宅ローン控除がうけられる場合があります」",
                    ("前年分の所得税の課税総所得金額等の5％(97,500円を限度)(B)",),
                ),
            ),
            note="認定低炭素住宅（2012年12月4日以後）も認定住宅として同じ上限とする。",
        ),
        Version(
            "2013-01-01",
            {
                "deduction_years": 10,
                "phase_1_years": 10,
                "phase_1": flat(1),
                "balance_cap": man(2000),
                "balance_cap_certified": man(3000),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 50,
                "resident_tax_rate": 0.05,
                "resident_tax_cap": 97_500,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_2013,
                    "国税庁 情報（平成25年10月）「住宅借入金等特別控除等の改正の概要等について」（3ページ）",
                    ("2,000 万円 1.0％ 10 年間 20 万円 200 万円", "3,000 万円 1.0％ 10 年間 30 万円 300 万円"),
                ),
                Evidence(
                    MIC,
                    MIC_HOUSING_LOAN,
                    "総務省「個人住民税の住宅ローン控除がうけられる場合があります」",
                    ("前年分の所得税の課税総所得金額等の5％(97,500円を限度)(B)",),
                ),
            ),
        ),
        Version(
            "2014-04-01",
            {
                "deduction_years": 10,
                "phase_1_years": 10,
                "phase_1": flat(1),
                "balance_cap": man(4000),
                "balance_cap_certified": man(5000),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 50,
                "resident_tax_rate": 0.07,
                "resident_tax_cap": 136_500,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_2013,
                    "国税庁 情報（平成25年10月）「住宅借入金等特別控除等の改正の概要等について」（3ページ）",
                    ("該当する場合 4,000 万円 1.0％ 10 年間 40 万円", "該当する場合 5,000 万円 1.0％ 10 年間 50 万円"),
                ),
                Evidence(
                    MIC,
                    MIC_HOUSING_LOAN,
                    "総務省「個人住民税の住宅ローン控除がうけられる場合があります」",
                    ("前年分の所得税の課税総所得金額等の7％(136,500円を限度)(C)",),
                ),
            ),
            note=(
                "特定取得（住宅の対価に8％または10％の消費税がかかる取得）の場合。新築住宅は特定取得にあたるとする。"
                "2014年1〜3月の居住（上限2,000万円）は年ターンの決まり（7月1日の版）で使わない。"
            ),
        ),
        Version(
            "2019-10-01",
            {
                "deduction_years": 13,
                "phase_1_years": 10,
                "phase_1": flat(1),
                "phase_2_years": 3,
                "phase_2": flat(1),
                "price_limit_phase": 2,
                "price_limit_rate": 0.02,
                "price_limit_divisor": 3,
                "consumption_tax_rate": 0.10,
                "balance_cap": man(4000),
                "balance_cap_certified": man(5000),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 50,
                "resident_tax_rate": 0.07,
                "resident_tax_cap": 136_500,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_TA_1212,
                    "国税庁 タックスアンサー No.1212「消費税率10％への引上げに伴う住宅ローン控除の特例」",
                    (
                        "②（住宅取得等対価の額－消費税額）〔上限4,000万円〕×２％÷３",
                        "この特別控除を受ける年分の合計所得金額が、3,000万円以下であること。",
                    ),
                ),
                Evidence(
                    NTA_DEDUCTION,
                    NTA_TA_1213,
                    "国税庁 タックスアンサー No.1213（認定住宅の新築等をした場合）",
                    ("②（住宅取得等対価の額－消費税額）〔上限5,000万円〕×２％÷３",),
                ),
                Evidence(
                    MIC,
                    MIC_HOUSING_LOAN,
                    "総務省「個人住民税の住宅ローン控除がうけられる場合があります」",
                    ("前年分の所得税の課税総所得金額等の7％(136,500円を限度)(C)",),
                ),
            ),
            note=(
                "特別特定取得（消費税10％）で2019年10月1日〜2020年12月31日に住み始めた場合の13年の特例。"
                "11〜13年目は、残高×1％と（住宅の対価の額－消費税額）〔上限は残高の上限と同じ〕×2％÷3 の少ないほう。"
            ),
        ),
        Version(
            "2021-01-01",
            {
                "deduction_years": 10,
                "phase_1_years": 10,
                "phase_1": flat(1),
                "balance_cap": man(4000),
                "balance_cap_certified": man(5000),
                "public_loan_weight": 1.0,
                "income_limit": man(3000),
                "floor_area_min": 50,
                "resident_tax_rate": 0.07,
                "resident_tax_cap": 136_500,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_NENCHO_2023,
                    "国税庁『令和5年分 年末調整のしかた』〔参考〕控除限度額等の一覧表（28ページ）",
                    ("平成２６年４月１日から 令和３年１２月３１日まで", "１ ．０ ％ ― ４０ 万 円"),
                ),
                Evidence(
                    MIC,
                    MIC_HOUSING_LOAN,
                    "総務省「個人住民税の住宅ローン控除がうけられる場合があります」",
                    ("前年分の所得税の課税総所得金額等の7％(136,500円を限度)(C)",),
                ),
            ),
            note=(
                "2021年の居住の本則（10年）。契約の期限つきの13年の特例（特別特例取得）は、契約日を持たないので入れていない。"
            ),
        ),
        Version(
            "2022-01-01",
            {
                "deduction_years": 13,
                "phase_1_years": 13,
                "phase_1": flat(0.7),
                "balance_cap": man(3000),
                "balance_cap_certified": man(5000),
                "balance_cap_zeh": man(4500),
                "balance_cap_energy_efficient": man(4000),
                "public_loan_weight": 1.0,
                "income_limit": man(2000),
                "floor_area_min": 50,
                "resident_tax_rate": 0.05,
                "resident_tax_cap": 97_500,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_NENCHO_2023,
                    "国税庁『令和5年分 年末調整のしかた』〔参考〕控除限度額等の一覧表（29ページ）",
                    (
                        "令和４年１月１日から 令和４年１２月３１日ま で 本則 １３ 年 間",
                        "３ ，０００ 万 円",
                        "５ ，０００ 万 円",
                        "４ ，５ ０ ０ 万 円",
                        "４ ，０００ 万 円",
                        "０．７％",
                    ),
                ),
                Evidence(
                    NTA_DEDUCTION,
                    NTA_TA_1211_1,
                    "国税庁 タックスアンサー No.1211-1「住宅の新築等をし、令和4年以降に居住の用に供した場合」",
                    ("この特別控除を受ける年分の合計所得金額が、2,000万円以下であること。",),
                ),
                Evidence(
                    MIC,
                    MIC_HOUSING_LOAN,
                    "総務省「個人住民税の住宅ローン控除がうけられる場合があります」",
                    ("前年分の所得税の課税総所得金額等の5％(97,500円を限度)(B)",),
                ),
            ),
            note=(
                "2022〜2023年の居住。床面積40〜50㎡（合計所得1,000万円以下）の特例は入れていない（床面積の下限は50㎡）。"
            ),
        ),
        Version(
            "2024-01-01",
            {
                "deduction_years": 13,
                "phase_1_years": 13,
                "phase_1": flat(0.7),
                "balance_cap": 0,
                "balance_cap_certified": man(4500),
                "balance_cap_zeh": man(3500),
                "balance_cap_energy_efficient": man(3000),
                "family_balance_cap_certified": man(5000),
                "family_balance_cap_zeh": man(4500),
                "family_balance_cap_energy_efficient": man(4000),
                "family_child_age_below": 19,
                "family_spouse_age_below": 40,
                "public_loan_weight": 1.0,
                "income_limit": man(2000),
                "floor_area_min": 50,
                "resident_tax_rate": 0.05,
                "resident_tax_cap": 97_500,
            },
            (
                Evidence(
                    NTA_DEDUCTION,
                    NTA_TA_1211_1,
                    "国税庁 タックスアンサー No.1211-1「住宅の新築等をし、令和4年以降に居住の用に供した場合」",
                    (
                        "年末残高等×0.7％（31.5万円）（注1）",
                        "年末残高等×0.7％（24.5万円）（注2）",
                        "年末残高等×0.7％（21万円）（注3）",
                        "この特別控除を受ける年分の合計所得金額が、2,000万円以下であること。",
                    ),
                ),
                Evidence(
                    MLIT_WEB,
                    MLIT_DEDUCTION_HISTORY,
                    "国土交通省 審議会資料「住宅ローン減税の概要」（2ページ）",
                    (
                        "（2023年までに新築の建築確認 ： 2,000万円）",
                        "※「19歳未満の子を有する世帯」又は「夫婦のいずれかが40歳未満の世帯」",
                    ),
                ),
                Evidence(
                    MIC,
                    MIC_HOUSING_LOAN,
                    "総務省「個人住民税の住宅ローン控除がうけられる場合があります」",
                    ("前年分の所得税の課税総所得金額等の5％(97,500円を限度)(B)",),
                ),
            ),
            note=(
                "2024〜2025年の居住。その他の住宅は0円（2023年までに建築確認を受けたものは2,000万円・10年だが、"
                "建築確認の日を持たないので入れていない）。子育て世帯・若者夫婦世帯は2022〜2023年と同じ上限。"
            ),
        ),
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
        *(health_insurance(pref) for pref in common.PREFECTURES),
        old_age_pension(),
        old_age_pension_birth_cohort(),
        HOUSING_LOAN_DEDUCTION,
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

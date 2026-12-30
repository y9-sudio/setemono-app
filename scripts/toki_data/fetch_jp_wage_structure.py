"""賃金構造基本統計調査（厚生労働省）の令和7年（2025年）の表から、年齢・学歴別の年収の断面の表を作る（P4）。

e-Stat の「一般労働者 産業大分類」第1表「学歴、年齢階級別きまって支給する現金給与額、所定内給与額及び
年間賞与その他特別給与額（産業計・産業別）」の Excel（statInfId=000040420843）の「産業計」シートを使う。
民営事業所・企業規模計（10人以上）・男女計の一般労働者（短時間労働者を除く）。

年収（千円/年）＝ きまって支給する現金給与額（6月分、千円）× 12 ＋ 年間賞与その他特別給与額（前年1年間、千円）。
この組み合わせ方は人生モデルの計算のしかたで、表の値そのものではない（表の note に書く）。
2003年3月までの厚生年金保険料は賞与にかからなかったので、「毎月の給与×12」と「賞与」を別の行（component）で持つ。
e-Stat のファイルのダウンロード URL から取る。スクレイピングはしない。
"""

from __future__ import annotations

import io
import unicodedata
from typing import Any

import openpyxl

from .common import download, round_value, source_ref

SOURCE_ID = "jp-mhlw-wage-structure-survey"
URL = "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000040420843&fileKind=4"
SHEET = "産業計"
SURVEY_YEAR = 2025

# 男女計の区分の見出し（空白を除いた形）→ 学歴のコード
EDUCATION_LABELS = {
    "男女計学歴計": "all",
    "中学": "junior_high",
    "高校": "high_school",
    "専門学校": "vocational",
    "高専・短大": "junior_college",
    "男女計大学": "university",
    "大学院": "graduate",
}
EDUCATION_TITLES = {
    "all": "学歴計",
    "junior_high": "中学卒",
    "high_school": "高校卒",
    "vocational": "専門学校卒",
    "junior_college": "高専・短大卒",
    "university": "大学卒",
    "graduate": "大学院卒",
}
# 年齢階級の見出し（NFKC・空白なし）→ コード
AGE_LABELS = {
    "~19歳": "15_19",
    "20~24歳": "20_24",
    "25~29歳": "25_29",
    "30~34歳": "30_34",
    "35~39歳": "35_39",
    "40~44歳": "40_44",
    "45~49歳": "45_49",
    "50~54歳": "50_54",
    "55~59歳": "55_59",
    "60~64歳": "60_64",
    "65~69歳": "65_69",
    "70歳~": "70_plus",
}
AGE_TITLES = {
    "15_19": "19歳以下",
    "20_24": "20〜24歳",
    "25_29": "25〜29歳",
    "30_34": "30〜34歳",
    "35_39": "35〜39歳",
    "40_44": "40〜44歳",
    "45_49": "45〜49歳",
    "50_54": "50〜54歳",
    "55_59": "55〜59歳",
    "60_64": "60〜64歳",
    "65_69": "65〜69歳",
    "70_plus": "70歳以上",
}

COMPONENT_TITLES = {
    "scheduled": "きまって支給する現金給与額×12",
    "bonus": "年間賞与その他特別給与額",
}

# 列（0始まり）：2 区分、3 年齢、7 きまって支給する現金給与額（千円）、9 年間賞与その他特別給与額（千円）
LABEL_COL, MONTHLY_COL, BONUS_COL = 2, 7, 9
WORKERS_COL = 10  # 労働者数（十人）


def _key(text: object) -> str:
    return "".join(unicodedata.normalize("NFKC", str(text)).split()).replace("～", "~")


def build_tables() -> list[dict[str, Any]]:
    return [_education_table(), _employment_table(), _industry_table()]


def _education_table() -> dict[str, Any]:
    got = download(URL, SOURCE_ID, "chingin_r07_sangyo_daibunrui_01.xlsx")
    book = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)
    rows = [tuple(row) for row in book[SHEET].iter_rows(values_only=True)]

    head = _key("".join(str(c) for row in rows[:12] for c in row if c))
    for phrase in ("令和7年賃金構造基本統計調査", "民営事業所", "産業計", "企業規模計(10人以上)"):
        if _key(phrase) not in head:
            raise ValueError(f"表の見出しに「{phrase}」が見つかりません")
    units = _key("".join(str(c) for c in rows[11] if c))
    if "千円" not in units:
        raise ValueError("単位（千円）の行が見つかりません")

    out_rows: list[dict[str, Any]] = []
    education: str | None = None
    seen_sections: set[str] = set()
    for row in rows:
        label = row[LABEL_COL]
        if not isinstance(label, str):
            continue
        key = _key(label)
        if key in EDUCATION_LABELS and EDUCATION_LABELS[key] not in seen_sections:
            education = EDUCATION_LABELS[key]
            seen_sections.add(education)
            continue
        if key.startswith(("不明", "男", "女")) or key.endswith("学歴計"):
            education = None  # 男女計の区分が終わった（不明・男・女の区分は使わない）
            continue
        if education is None or key not in AGE_LABELS:
            continue
        monthly, bonus = row[MONTHLY_COL], row[BONUS_COL]
        if not isinstance(monthly, (int, float)) or not isinstance(bonus, (int, float)):
            continue  # 「-」（該当者なし）
        for component, value in (("scheduled", float(monthly) * 12), ("bonus", float(bonus))):
            out_rows.append(
                {
                    "dims": {"education": education, "age": AGE_LABELS[key], "component": component},
                    "value": round_value(value, 1),
                }
            )

    if seen_sections != set(EDUCATION_TITLES):
        raise ValueError(f"学歴の区分がそろっていません: {sorted(seen_sections)}")

    return {
        "id": "jp.annual_earnings_by_age_education",
        "place": "JP",
        "title": "年齢・学歴別の年収（一般労働者、男女計）",
        "unit": "千円/年",
        "year": SURVEY_YEAR,
        "kind": "fact",
        "dimensions": {
            "education": {"title": "学歴", "values": EDUCATION_TITLES},
            "age": {"title": "年齢階級", "values": AGE_TITLES},
            "component": {"title": "内訳", "values": COMPONENT_TITLES},
        },
        "rows": out_rows,
        "sources": [
            source_ref(
                SOURCE_ID,
                got,
                "令和7年 一般労働者 産業大分類 第1表 学歴、年齢階級別きまって支給する現金給与額、"
                "所定内給与額及び年間賞与その他特別給与額（産業計、民営事業所、企業規模計（10人以上）、男女計）",
            )
        ],
        "note": (
            "年収は「きまって支給する現金給与額（6月分）× 12」（scheduled）と「年間賞与その他特別給与額（前年1年間）」"
            "（bonus）の合計（人生モデルの計算のしかた。表に年収の欄はない。×12 も計算）。一般労働者（短時間労働者を除く）。"
            "19歳以下の大学・大学院卒など、該当者のいない組み合わせは行がない。"
        ),
    }


# 雇用形態別 第1表（雇用形態、学歴、年齢階級別。企業規模の4つの区分の列がある）。雇用形態ごとに別のファイル
EMPLOYMENT_FILES = {
    "regular": ("000040421141", "正社員・正職員計"),
    "non_regular": ("000040421142", "正社員・正職員以外計"),
}
EMPLOYMENT_TITLES = {"regular": "正社員・正職員", "non_regular": "正社員・正職員以外"}
FIRM_SIZE_LABELS = {
    "企業規模計(10人以上)": "all",
    "1,000人以上": "large",
    "100~999人": "medium",
    "10~99人": "small",
}
FIRM_SIZE_TITLES = {
    "all": "企業規模計（10人以上）",
    "large": "1,000人以上",
    "medium": "100〜999人",
    "small": "10〜99人",
}
# 企業規模の区分の列のかたまりの中の位置：+4 きまって支給する現金給与額、+6 年間賞与、+7 労働者数（十人）
MONTHLY_OFFSET, BONUS_OFFSET, WORKERS_OFFSET = 4, 6, 7


def _employment_sheet(
    employment: str,
) -> tuple[Any, list[tuple[Any, ...]], int, dict[str, int]]:
    """雇用形態のファイルを取り、（取得の記録、行、区分の列、企業規模ごとの列のかたまりの始まり）を返す。"""
    stat_id, label = EMPLOYMENT_FILES[employment]
    url = f"https://www.e-stat.go.jp/stat-search/file-download?statInfId={stat_id}&fileKind=4"
    got = download(url, SOURCE_ID, f"chingin_r07_koyoukeitai_01_{employment}.xlsx")
    book = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)
    rows = [tuple(row) for row in book[SHEET].iter_rows(values_only=True)]

    head = _key("".join(str(c) for row in rows[:9] for c in row if c))
    for phrase in ("令和7年賃金構造基本統計調査", "雇用形態別第1表", "民営事業所", label, "産業計"):
        if _key(phrase) not in head:
            raise ValueError(f"{employment}: 表の見出しに「{phrase}」が見つかりません")

    size_row = next(row for row in rows if any(_key(c) == "企業規模計(10人以上)" for c in row if c))
    starts: dict[str, int] = {}
    for col, cell in enumerate(size_row):
        if cell is not None and _key(cell) in FIRM_SIZE_LABELS:
            starts[FIRM_SIZE_LABELS[_key(cell)]] = col
    # 区分（男女計・学歴計、年齢階級）の見出しは、企業規模計の列のかたまりのすぐ左の列
    label_col = starts.get("all", 0) - 1
    if label_col < 0 or set(starts) != set(FIRM_SIZE_TITLES):
        raise ValueError(f"{employment}: 企業規模の列がそろっていません: {starts}")
    units = next(row for row in rows if any(_key(c) == "千円" for c in row if c))
    for size, start in starts.items():
        if _key(units[start + MONTHLY_OFFSET]) != "千円" or _key(units[start + WORKERS_OFFSET]) != "十人":
            raise ValueError(f"{employment}/{size}: 列の単位が想定と違います")
    return got, rows, label_col, starts


def _age_rows(rows: list[tuple[Any, ...]], label_col: int) -> dict[str, tuple[Any, ...]]:
    """男女計・学歴計の区分の年齢階級の行（最初の「男女計学歴計」の次から、次の区分の見出しまで）。"""
    out: dict[str, tuple[Any, ...]] = {}
    inside = False
    for row in rows:
        label = row[label_col] if len(row) > label_col else None
        if not isinstance(label, str):
            continue
        key = _key(label)
        if key == "男女計学歴計":
            inside = True
            continue
        if inside:
            if key not in AGE_LABELS:
                break
            out[AGE_LABELS[key]] = row
    if set(out) != set(AGE_TITLES):
        raise ValueError(f"年齢階級の行がそろっていません: {sorted(out)}")
    return out


def _employment_table() -> dict[str, Any]:
    earnings_rows: list[dict[str, Any]] = []
    sources: list[dict[str, str]] = []
    for employment in EMPLOYMENT_FILES:
        got, rows, label_col, starts = _employment_sheet(employment)
        for age, row in _age_rows(rows, label_col).items():
            for size, start in starts.items():
                monthly, bonus = row[start + MONTHLY_OFFSET], row[start + BONUS_OFFSET]
                if not isinstance(monthly, (int, float)) or not isinstance(bonus, (int, float)):
                    continue  # 「-」（該当者なし）
                for component, value in (("scheduled", float(monthly) * 12), ("bonus", float(bonus))):
                    earnings_rows.append(
                        {
                            "dims": {
                                "employment": employment,
                                "firm_size": size,
                                "age": age,
                                "component": component,
                            },
                            "value": round_value(value, 1),
                        }
                    )
        sources.append(
            source_ref(
                SOURCE_ID,
                got,
                f"令和7年 一般労働者 雇用形態別 第1表 雇用形態、年齢階級別きまって支給する現金給与額、"
                f"所定内給与額及び年間賞与その他特別給与額（{EMPLOYMENT_FILES[employment][1]}、産業計、民営事業所、"
                f"statInfId={EMPLOYMENT_FILES[employment][0]}）の男女計・学歴計",
            )
        )
    return {
        "id": "jp.annual_earnings_by_age_employment_firm_size",
        "place": "JP",
        "title": "年齢・雇用形態・企業規模別の年収（一般労働者、男女計・学歴計）",
        "unit": "千円/年",
        "year": SURVEY_YEAR,
        "kind": "fact",
        "dimensions": {
            "employment": {"title": "雇用形態", "values": EMPLOYMENT_TITLES},
            "firm_size": {"title": "企業規模", "values": FIRM_SIZE_TITLES},
            "age": {"title": "年齢階級", "values": AGE_TITLES},
            "component": {"title": "内訳", "values": COMPONENT_TITLES},
        },
        "rows": earnings_rows,
        "sources": sources,
        "note": (
            "年収の組み合わせ方は jp.annual_earnings_by_age_education と同じ（6月分のきまって支給する現金給与額×12 と、"
            "前年1年間の賞与）。一般労働者（短時間労働者を除く）なので、正社員・正職員以外にはパートタイムの人は入らない。"
            "該当者のいない組み合わせは行がない。"
        ),
    }


# 業種別（P21）。同じファイルの「産業計」と「Ｅ製造業」のシートを使う
INDUSTRY_SHEETS = {"all": "産業計", "manufacturing": "Ｅ製造業"}
INDUSTRY_TITLES = {"all": "産業計", "manufacturing": "製造業", "other": "製造業以外"}


def rest_average(total: float, total_workers: float, part: float, part_workers: float) -> float:
    """全体の平均から一部を除いた、残りの人の平均（労働者数で重みづけ）。"""
    if not 0 < part_workers < total_workers:
        raise ValueError(f"労働者数が想定と違います: 全体 {total_workers}、一部 {part_workers}")
    return (total * total_workers - part * part_workers) / (total_workers - part_workers)


def _industry_table() -> dict[str, Any]:
    got = download(URL, SOURCE_ID, "chingin_r07_sangyo_daibunrui_01.xlsx")
    book = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)
    ages: dict[str, dict[str, tuple[Any, ...]]] = {}
    for industry, sheet in INDUSTRY_SHEETS.items():
        rows = [tuple(row) for row in book[sheet].iter_rows(values_only=True)]
        head = _key("".join(str(c) for row in rows[:12] for c in row if c))
        for phrase in ("令和7年賃金構造基本統計調査", "民営事業所", sheet, "企業規模計(10人以上)", "十人"):
            if _key(phrase) not in head:
                raise ValueError(f"{sheet}: 表の見出しに「{phrase}」が見つかりません")
        ages[industry] = _age_rows(rows, LABEL_COL)

    out_rows: list[dict[str, Any]] = []
    for age in AGE_TITLES:
        everyone, factory = ages["all"][age], ages["manufacturing"][age]
        for component, col, months in (("scheduled", MONTHLY_COL, 12), ("bonus", BONUS_COL, 1)):
            total, part = float(everyone[col]) * months, float(factory[col]) * months
            rest = rest_average(total, float(everyone[WORKERS_COL]), part, float(factory[WORKERS_COL]))
            for industry, value in (("all", total), ("manufacturing", part), ("other", rest)):
                out_rows.append(
                    {
                        "dims": {"industry": industry, "age": age, "component": component},
                        "value": round_value(value, 1),
                    }
                )
    return {
        "id": "jp.annual_earnings_by_age_industry",
        "place": "JP",
        "title": "年齢・業種別の年収（一般労働者、男女計・学歴計、製造業とそれ以外）",
        "unit": "千円/年",
        "year": SURVEY_YEAR,
        "kind": "fact",
        "dimensions": {
            "industry": {"title": "業種", "values": INDUSTRY_TITLES},
            "age": {"title": "年齢階級", "values": AGE_TITLES},
            "component": {"title": "内訳", "values": COMPONENT_TITLES},
        },
        "rows": out_rows,
        "sources": [
            source_ref(
                SOURCE_ID,
                got,
                "令和7年 一般労働者 産業大分類 第1表 年齢階級別きまって支給する現金給与額、所定内給与額及び"
                "年間賞与その他特別給与額（産業計・Ｅ製造業、民営事業所、企業規模計（10人以上）、男女計・学歴計）",
            )
        ],
        "note": (
            "年収の組み合わせ方は jp.annual_earnings_by_age_education と同じ。「製造業以外」は表にない区分で、産業計から"
            "製造業を労働者数で重みづけして除いた値（計算）。産業計には、農林漁業と公務で働く人は入っていない。"
        ),
    }

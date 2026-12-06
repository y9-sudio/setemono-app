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


def _key(text: object) -> str:
    return "".join(unicodedata.normalize("NFKC", str(text)).split()).replace("～", "~")


def build_tables() -> list[dict[str, Any]]:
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

    return [
        {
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
    ]

"""国勢調査の「年齢・最終卒業学校の種類別の人口」から、生まれた年代ごとの学歴の割合の表を作る（P11）。

平成12年国勢調査 最終報告書「日本の人口」第23表 その4（1990年の国勢調査、男女計、全国）を使う。
1990年に30〜69歳だった人は1920〜1960年ごろの生まれで、学校を終えているので、その世代が実際に進んだ学校の
割合が分かる。始まりの年より前の進路（15歳・18歳）を決める確率に使う。
e-Stat のファイルのダウンロード URL から取る。スクレイピングはしない。
"""

from __future__ import annotations

from typing import Any

import xlrd

from .common import download, round_value, source_ref

SOURCE_ID = "jp-stat-census"
URL = "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000000036AD5&fileKind=0"
CENSUS_YEAR = 1990
EDUCATION_TITLES = {
    "primary": "初等教育（小学校・高等小学校・新制中学校など）",
    "secondary": "中等教育（旧制中学校・高等女学校・新制高校など）",
    "higher": "高等教育（旧制高校・専門学校・短大・大学など）",
}


def build_tables() -> list[dict[str, Any]]:
    got = download(URL, SOURCE_ID, "023-04_education_by_age_1990.xls")
    sheet = xlrd.open_workbook(file_contents=got.body).sheet_by_index(0)
    head = "".join("".join(str(c).split()) for r in range(12) for c in sheet.row_values(r))
    for phrase in ("最終卒業学校の種類", "平成2年", "初等教育", "中等教育", "高等教育"):
        if phrase not in head and phrase.replace("2", "２") not in head:
            raise ValueError(f"学歴の表の見出しに「{phrase}」が見つかりません")

    rows: list[dict[str, Any]] = []
    ages: dict[str, str] = {}
    for r in range(11, sheet.nrows):
        numbers = [float(c) for c in sheet.row_values(r) if isinstance(c, float)]
        texts = ["".join(str(c).split()) for c in sheet.row_values(r) if not isinstance(c, float)]
        if "男" in texts:
            break  # ここから男女別（使わない）
        # 年齢の行：下限、上限、総数、卒業者の総数、初等教育、中等教育、高等教育、…
        if "～" not in "".join(texts) or len(numbers) < 7:
            continue
        low, high = int(numbers[0]), int(numbers[1])
        if not 30 <= low <= 65:
            continue
        by_level = numbers[4:7]
        if high != low + 4 or abs(sum(by_level) - numbers[3]) > numbers[3] * 0.02:
            raise ValueError(f"{low}〜{high}歳: 学歴の内訳の合計が卒業者の総数と合いません: {numbers[:7]}")
        band = f"{low}_{high}"
        ages[band] = f"{low}〜{high}歳（{CENSUS_YEAR - high - 1}〜{CENSUS_YEAR - low}年生まれ）"
        for level, count in zip(EDUCATION_TITLES, by_level):
            rows.append(
                {
                    "dims": {"age": band, "education": level},
                    "value": round_value(100 * count / sum(by_level), 1),
                }
            )
    if len(ages) != 8:
        raise ValueError(f"年齢階級の数が想定と違います: {sorted(ages)}")

    return [
        {
            "id": "jp.education_by_age_1990",
            "place": "JP",
            "title": "年齢別の最終学歴の割合（1990年の国勢調査、男女計）",
            "unit": "%",
            "year": CENSUS_YEAR,
            "kind": "fact",
            "dimensions": {
                "age": {"title": "1990年10月1日の年齢", "values": ages},
                "education": {"title": "最終卒業学校", "values": EDUCATION_TITLES},
            },
            "rows": rows,
            "sources": [
                source_ref(
                    SOURCE_ID,
                    got,
                    "平成12年国勢調査 最終報告書「日本の人口」第23表 在学か否かの別・最終卒業学校の種類、"
                    "年齢（5歳階級）、男女別15歳以上人口（全国）その4 平成2年",
                )
            ],
            "note": (
                "卒業者のうち学校の種類が分かる人を100%とした割合（表の人数から計算）。1990年まで生きていた人の割合なので、"
                "それまでに亡くなった人は入っていない。"
            ),
        }
    ]

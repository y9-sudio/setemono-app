"""建築着工統計調査の時系列（構造別・用途別、都道府県別）から、住宅の建築単価を作る（P5）。

国土交通省「建築着工統計調査報告 時系列一覧」の「【建築物】構造別・用途別 都道府県別」（001998976.xls）。
年度ごとのシートに、都道府県ごと・用途ごとの建築物の数、床面積の合計（m²）、工事費予定額（万円）がある。
居住専用の建築物について、次の2本を都道府県ごとに作る（1m²あたりの工事費予定額、円/m²）。

- 木造：木造の工事費予定額 ÷ 木造の床面積
- 木造以外：（総計 − 木造）の工事費予定額 ÷（総計 − 木造）の床面積

用途の分け方は途中で変わる。古い年度は「居住専用建築物」、新しい年度は「居住専用住宅」と
「居住専用準住宅」（寮・寄宿舎など）に分かれるので、「居住専用住宅」だけを使う。
令和6年度は2枚のシート（4月〜12月、1月〜3月）に分かれているので足し合わせる。
年度の途中までしかない最新の年度（シート名に「年度」だけがあり、年度が終わっていないもの）は使わない。
"""

from __future__ import annotations

import re
import unicodedata
from typing import Any

import xlrd

from . import municipal_codes
from .common import download, era_to_year, in_range, source_ref, to_halfwidth_digits

SOURCE_ID = "jp-mlit-housing-starts"
URL = "https://www.mlit.go.jp/sogoseisaku/jouhouka/content/001998976.xls"

# 年度が終わっていて、使ってよい最後の年度（令和7年度のシートは年度の途中の値）
LAST_COMPLETE_FISCAL_YEAR = 2024

SHEET_PATTERN = re.compile(r"(昭和|平成|令和)(元|\d+)年度")
RESIDENTIAL_LABELS = ("居住専用建築物", "居住専用住宅")

# 列（0始まり）：総計の床面積・工事費予定額、木造の床面積・工事費予定額
TOTAL_AREA, TOTAL_COST, WOOD_AREA, WOOD_COST = 2, 3, 5, 6


def _clean(text: object) -> str:
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", str(text)))


def _short_prefecture(name: str) -> str:
    """「東京都」→「東京」、「北海道」はそのまま。"""
    return name if name == "北海道" else re.sub(r"[都府県]$", "", name)


def _check_header(sheet: xlrd.sheet.Sheet) -> None:
    labels = [_clean(sheet.cell_value(4, c)) for c in range(sheet.ncols)]
    units = [_clean(sheet.cell_value(5, c)) for c in range(sheet.ncols)]
    expected = {TOTAL_AREA: "床面積", TOTAL_COST: "工事費", WOOD_AREA: "床面積", WOOD_COST: "工事費"}
    for column, word in expected.items():
        if not labels[column].startswith(word):
            raise ValueError(f"{sheet.name}: {column} 列目が {word} ではありません: {labels[column]}")
    if units[TOTAL_AREA] != "平方メートル" or units[TOTAL_COST] != "万円":
        raise ValueError(f"{sheet.name}: 単位が想定と違います: {units[TOTAL_AREA]}, {units[TOTAL_COST]}")
    if not _clean(sheet.cell_value(3, 4)).startswith("木造"):
        raise ValueError(f"{sheet.name}: 5列目からが木造ではありません")


def _residential_rows(
    sheet: xlrd.sheet.Sheet, prefectures: dict[str, str], labels_used: set[str]
) -> dict[str, tuple[float, float, float, float]]:
    """都道府県コード → 居住専用の（総計の床面積、総計の工事費、木造の床面積、木造の工事費）。"""
    out: dict[str, tuple[float, float, float, float]] = {}
    current: str | None = None
    for r in range(7, sheet.nrows):
        label = _clean(sheet.cell_value(r, 0))
        if label in prefectures:
            current = prefectures[label]
            continue
        if current is None or current in out:
            continue
        name = re.sub(r"^[0-9]+\.", "", label)
        if name in RESIDENTIAL_LABELS:
            values = [sheet.cell_value(r, c) for c in (TOTAL_AREA, TOTAL_COST, WOOD_AREA, WOOD_COST)]
            if not all(isinstance(v, float) for v in values):
                raise ValueError(f"{sheet.name} {r} 行目の値が数値ではありません: {values}")
            out[current] = (values[0], values[1], values[2], values[3])
            labels_used.add(name)
    return out


def _fiscal_year(sheet_name: str) -> int | None:
    match = SHEET_PATTERN.search(to_halfwidth_digits(sheet_name))
    if match is None:
        return None
    return era_to_year(match.group(1), 1 if match.group(2) == "元" else int(match.group(2)))


def build_place_tables() -> list[dict[str, Any]]:
    names, names_got = municipal_codes.load()
    prefectures: dict[str, str] = {}
    for code, municipality in names.items():
        prefectures.setdefault(_short_prefecture(municipality.prefecture), code[:2])
    if len(prefectures) != 47:
        raise ValueError(f"都道府県の数が47ではありません: {len(prefectures)}")
    full_names = {
        code[:2]: municipality.prefecture for code, municipality in sorted(names.items(), reverse=True)
    }

    got = download(URL, SOURCE_ID, "001998976.xls")
    book = xlrd.open_workbook(file_contents=got.body)
    sums: dict[int, dict[str, list[float]]] = {}
    labels_by_year: dict[int, set[str]] = {}
    residential_label: dict[int, set[str]] = {}
    for sheet in book.sheets():
        fiscal_year = _fiscal_year(sheet.name)
        if fiscal_year is None:
            raise ValueError(f"シート名から年度を読めません: {sheet.name!r}")
        if fiscal_year > LAST_COMPLETE_FISCAL_YEAR:
            continue
        _check_header(sheet)
        if not _clean(sheet.cell_value(7, 0)).startswith("全国"):
            raise ValueError(f"{sheet.name}: 8行目が全国ではありません")
        rows = _residential_rows(sheet, prefectures, residential_label.setdefault(fiscal_year, set()))
        if len(rows) != 47:
            raise ValueError(f"{sheet.name}: 居住専用の行が47都道府県分ありません（{len(rows)}）")
        year_sums = sums.setdefault(fiscal_year, {})
        for pref, values in rows.items():
            acc = year_sums.setdefault(pref, [0.0, 0.0, 0.0, 0.0])
            for i, value in enumerate(values):
                acc[i] += value
        labels_by_year.setdefault(fiscal_year, set()).add(sheet.name.strip())

    years = sorted(sums)
    for year in years:
        if len(residential_label[year]) != 1:
            raise ValueError(f"{year}年度に居住専用の分け方が混ざっています: {residential_label[year]}")
    new_label_from = min(y for y in years if "居住専用住宅" in residential_label[y])
    split_years = sorted(y for y, sheets in labels_by_year.items() if len(sheets) > 1)

    wood: dict[str, list[dict[str, Any]]] = {}
    other: dict[str, list[dict[str, Any]]] = {}
    for year in years:
        if not in_range(year):
            continue
        for pref, (total_area, total_cost, wood_area, wood_cost) in sums[year].items():
            if wood_area > 0:
                wood.setdefault(pref, []).append(
                    {"year": year, "value": float(round(wood_cost / wood_area * 10000)), "kind": "fact"}
                )
            other_area = total_area - wood_area
            if other_area > 0:
                other.setdefault(pref, []).append(
                    {
                        "year": year,
                        "value": float(round((total_cost - wood_cost) / other_area * 10000)),
                        "kind": "fact",
                    }
                )

    refs = [
        source_ref(
            SOURCE_ID,
            got,
            f"001998976.xls（構造別・用途別 都道府県別）{years[0]}〜{years[-1]}年度のシート、居住専用の行",
        ),
        source_ref(municipal_codes.SOURCE_ID, names_got, "R6.1.1現在の団体（都道府県名）"),
    ]
    note = (
        "建築着工統計調査（着工の届出の工事費予定額と床面積）。年度（4月〜翌3月）。"
        f"用途は、{new_label_from - 1}年度までは「居住専用建築物」、{new_label_from}年度からは「居住専用住宅」"
        "（資料で別の行になった「居住専用準住宅」を除く）。"
        "土地の代金は含まない。"
    )
    if split_years:
        note += f"{', '.join(str(y) for y in split_years)}年度は資料のシートが期間で分かれているので足し合わせた。"

    def table(table_id: str, title: str, series: dict[str, list[dict[str, Any]]], how: str) -> dict[str, Any]:
        return {
            "id": table_id,
            "place": "JP",
            "title": title,
            "unit": "円/m²",
            "period": "fiscal_year",
            "aggregation": "annual_flow",
            "priceBasis": {"kind": "nominal"},
            "places": {
                f"JP-{pref}": {"name": full_names[pref], "parent": "日本", "points": points}
                for pref, points in sorted(series.items())
            },
            "sources": refs,
            "note": note + how,
        }

    return [
        table(
            "jp.residential_building_cost_wood",
            "居住専用の建築物の1m²あたり工事費予定額（木造、都道府県別）",
            wood,
            "木造の工事費予定額 ÷ 木造の床面積。",
        ),
        table(
            "jp.residential_building_cost_non_wood",
            "居住専用の建築物の1m²あたり工事費予定額（木造以外、都道府県別）",
            other,
            "（総計 − 木造）の工事費予定額 ÷（総計 − 木造）の床面積。鉄筋コンクリート造・鉄骨造などをまとめたもの。",
        ),
    ]

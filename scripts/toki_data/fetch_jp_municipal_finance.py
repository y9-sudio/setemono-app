"""市町村の普通会計の歳入・歳出（決算）を作る（P12・P13）。

総務省「市町村別決算状況調」の「都市別 概況」（市）と「町村別 概況」（町）の2002〜2024年度（町は2003年度から）。
宝塚市は市の統計書の一般会計を使っている（fetch_jp_takarazuka.py）ので、ここでは作らない。
"""

from __future__ import annotations

import io
from typing import Any

import openpyxl
import xlrd

from . import documents
from .common import HOME_PLACES, Series, download, make_points, source_ref

FINANCE = "jp-mic-municipal-finance"
PLACES = {place: name for place, name in HOME_PLACES.items() if place != "JP-28214"}
CITIES = {place: name for place, name in PLACES.items() if name.endswith("市")}
TOWNS = {place: name for place, name in PLACES.items() if name.endswith("町")}

_ZAISEI = "https://www.soumu.go.jp/iken/zaisei/xls/"
_MAIN = "https://www.soumu.go.jp/main_content/"
# 年度 → 「都市別 概況」（歳入総額・歳出総額のある表）のファイル
FINANCE_URLS = {
    2002: _ZAISEI + "02_2.xls",
    2003: _ZAISEI + "h15_shichouson_02.XLS",
    2004: _ZAISEI + "h16_shichouson_02.xls",
    2005: _ZAISEI + "h17_shichouson_02.xls",
    2006: _ZAISEI + "h18_shichouson_02.xls",
    2007: _ZAISEI + "h19_shichouson_02.xls",
    2008: _ZAISEI + "h20_shichouson_02.xls",
    2009: _ZAISEI + "h21_shichouson_01.xls",
    2010: _ZAISEI + "h22_shichouson_01.xls",
    2011: _ZAISEI + "h23_shichouson_01.xls",
    2012: _MAIN + "000280101.XLS",
    2013: _MAIN + "000348614.xls",
    2014: _MAIN + "000402330.xls",
    2015: _MAIN + "000473891.xls",
    2016: _MAIN + "000539364.xls",
    2017: _MAIN + "000607403.xlsx",
    2018: _MAIN + "000676020.xlsx",
    2019: _MAIN + "000738076.xlsx",
    2020: _MAIN + "000800819.xlsx",
    2021: _MAIN + "000871018.xlsx",
    2022: _MAIN + "000937287.xlsx",
    2023: _MAIN + "000999900.xlsx",
    2024: _MAIN + "001061669.xlsx",
}
# 年度 → 「町村別」のファイル。2003〜2006年度は「歳入内訳」と「歳出内訳」の2つ、2007年度からは「概況」に両方の総額がある。
# 2002年度の町村別の表は、まだ見つかっていない（data/TODO.md）
TOWN_FINANCE_URLS = {
    2003: (_ZAISEI + "h15_shichouson_08.XLS", _ZAISEI + "h15_shichouson_09.XLS"),
    2004: (_ZAISEI + "h16_shichouson_08.xls", _ZAISEI + "h16_shichouson_09.xls"),
    2005: (_ZAISEI + "h17_shichouson_08.xls", _ZAISEI + "h17_shichouson_09.xls"),
    2006: (_ZAISEI + "h18_shichouson_08.xls", _ZAISEI + "h18_shichouson_09.xls"),
    2007: (_ZAISEI + "h19_shichouson_08.xls",),
    2008: (_ZAISEI + "h20_shichouson_08.xls",),
    2009: (_ZAISEI + "h21_shichouson_06.xls",),
    2010: (_ZAISEI + "h22_shichouson_06.xls",),
    2011: (_ZAISEI + "h23_shichouson_06.xls",),
    2012: (_MAIN + "000280106.XLS",),
    2013: (_MAIN + "000348619.xls",),
    2014: (_MAIN + "000402335.xls",),
    2015: (_MAIN + "000473896.xls",),
    2016: (_MAIN + "000539369.xls",),
    2017: (_MAIN + "000607408.xlsx",),
    2018: (_MAIN + "000676025.xlsx",),
    2019: (_MAIN + "000738081.xlsx",),
    2020: (_MAIN + "000800826.xlsx",),
    2021: (_MAIN + "000871023.xlsx",),
    2022: (_MAIN + "000937292.xlsx",),
    2023: (_MAIN + "000999905.xlsx",),
    2024: (_MAIN + "001061674.xlsx",),
}

Values = dict[str, dict[int, float]]


def _rows(body: bytes) -> list[list[Any]]:
    """Excel（xls・xlsx）の最初のシートの行。"""
    if body.startswith(b"PK"):
        sheet = openpyxl.load_workbook(io.BytesIO(body), read_only=True, data_only=True).worksheets[0]
        return [list(row) for row in sheet.iter_rows(values_only=True)]
    old = xlrd.open_workbook(file_contents=body).sheet_by_index(0)
    return [old.row_values(r) for r in range(old.nrows)]


def _text(cell: object) -> str:
    return "" if cell is None else documents.normalize(str(cell))


LABELS = ("歳入総額", "歳出総額")


def _read(url: str, filename: str, year: int, names: dict[str, str]) -> tuple[dict[str, Values], dict[str, str]]:
    """1つの表から、総額の種類 → 市町 → 年度 → 値 と、出典の参照。"""
    kind = "都市別" if names is CITIES else "町村別"
    got = download(url, FINANCE, filename)
    rows = _rows(got.body)
    head = [[_text(cell) for cell in row] for row in rows[:12]]
    if not any("単位千円" in cell for row in head for cell in row):
        raise ValueError(f"{year}年度の表に単位（千円）の表記がありません")
    header = next(row for row in head if any(label in row for label in LABELS))
    columns = {label: header.index(label) for label in LABELS if label in header}
    places = {name: place for place, name in names.items()}
    out: dict[str, Values] = {label: {} for label in columns}
    for row in rows:
        for cell in row:
            place = places.get(_text(cell))
            if place is None:
                continue
            for label, column in columns.items():
                if place in out[label]:  # 同じ名前の市町はほかの県にない。2行あれば止まる
                    raise ValueError(f"{year}年度の表に {names[place]} の行が2つあります")
                out[label][place] = {year: float(row[column])}
    totals = "・".join(columns)
    return out, source_ref(FINANCE, got, f"{year}年度 市町村別決算状況調 {kind} {totals}（{url}）")


def build() -> list[Series]:
    totals: dict[str, Values] = {label: {place: {} for place in PLACES} for label in LABELS}
    city_refs: list[dict[str, str]] = []
    town_refs: list[dict[str, str]] = []
    files = [(year, (url,), CITIES, city_refs, "cities") for year, url in FINANCE_URLS.items()]
    files += [(year, urls, TOWNS, town_refs, "towns") for year, urls in TOWN_FINANCE_URLS.items()]
    for year, urls, names, refs, name_part in files:
        for index, url in enumerate(urls):
            extension = url.rsplit(".", 1)[1].lower()
            suffix = f"_{index + 1}" if len(urls) > 1 else ""
            found, ref = _read(url, f"{year}_{name_part}{suffix}.{extension}", year, names)
            refs.append(ref)
            for label, values in found.items():
                for place, value in values.items():
                    totals[label][place] |= value
        for label in LABELS:
            missing_places = [place for place in names if year not in totals[label][place]]
            if missing_places:
                raise ValueError(f"{year}年度の表に、{label}のない市町があります: {missing_places}")
    out: list[Series] = []
    for place, name in PLACES.items():
        for key, label, values in (
            ("ordinary_account_revenue", "歳入", totals["歳入総額"][place]),
            ("ordinary_account_expenditure", "歳出", totals["歳出総額"][place]),
        ):
            points, missing = make_points(values)
            out.append(
                Series(
                    id=f"{place.lower()}.{key}",
                    place=place,
                    title=f"{name}の普通会計の{label}（決算）",
                    unit="千円",
                    period="fiscal_year",
                    aggregation="annual_flow",
                    price_basis={"kind": "nominal"},
                    points=points,
                    sources=city_refs if place in CITIES else town_refs,
                    note="総務省「市町村別決算状況調」の普通会計の決算額（年度、名目、千円）。普通会計は、市どうしを"
                    "比べるために一般会計と一部の特別会計をまとめ直したもので、宝塚市の指標に使っている一般会計とは"
                    "範囲が少し違う。",
                    missing_years=missing,
                )
            )
    return out

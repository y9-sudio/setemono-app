"""市町村の普通会計の歳入・歳出（決算）を作る（P12〜P14）。

総務省「市町村別決算状況調」の「都市別 概況」（市）と「町村別 概況」（町）の2002〜2024年度（町は2003年度から）。
それより前の1988〜2001年度（町は2002年度まで）は、同じ総務省の「地方財政状況調査」の調査表（e-Stat の CSV）の
「決算収支の状況」から取る（P14）。同じ年度の値が両方の資料で同じことを確かめる。
名古屋市だけは、市が公開している普通会計の長い表から1965・1970・1975・1980〜1987年度も足す（P18）。
宝塚市は市の統計書の一般会計を使っている（fetch_jp_takarazuka.py）ので、ここでは作らない。
"""

from __future__ import annotations

import csv
import io
from typing import Any

import openpyxl
import xlrd

from . import documents
from .census_age_books import NAGOYA
from .common import FORMER_CODES, HOME_PLACES, Series, download, make_points, source_ref

FINANCE = "jp-mic-municipal-finance"
SURVEY = "jp-mic-local-finance-survey"
PLACES = {place: name for place, name in HOME_PLACES.items() if place != "JP-28214"}
# 合併で新しくできた市は、できた年度から（さいたま市は2001年5月、合志市は2006年2月）。もとの市や町の決算は足さない
FIRST_FISCAL_YEAR = {"JP-11100": 2001, "JP-43216": 2005}
# 前のコード → 市町（市のコードが変わっただけのもの）
SURVEY_CODES = {place.removeprefix("JP-"): place for place in PLACES} | {
    codes[0]: place for place, codes in FORMER_CODES.items() if len(codes) == 1 and place in PLACES
}
SURVEY_CODES["11244"] = "JP-11100"  # 政令指定都市になる前のさいたま市（2001・2002年度）
FORMER_NAMES = {"26342": "田辺町"}
# 次の年度の表で、あとから編入した町や村の分を足して直してある市。その年度の表の値（編入する前の市の決算）を使う
RESTATED = {1989: {"JP-43100"}, 1990: {"JP-08201", "JP-22130"}, 1999: {"JP-15100"}}


def _expected(year: int) -> set[str]:
    return {place for place in PLACES if year >= FIRST_FISCAL_YEAR.get(place, 0)}


CITIES = {place: name for place, name in PLACES.items() if name.endswith(("市", "区"))}  # 東京都の特別区は都市別の表にある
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
# 2002年度の町村別の表は見つからないので、地方財政状況調査の値を使う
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

# 年度 → 地方財政状況調査（市町村分）の調査表「決算収支の状況」の CSV（e-Stat の statInfId）。
# どの表にも、その年度と前の年度の2行がある
SURVEY_IDS = {
    1989: "000031446963",
    1990: "000031447010",
    1991: "000031446381",
    1992: "000031445996",
    1993: "000031445839",
    1994: "000031445614",
    1995: "000031443593",
    1996: "000031442884",
    1997: "000031442518",
    1998: "000031443754",
    1999: "000031444074",
    2000: "000031442719",
    2001: "000031442472",
    2002: "000031442197",
}
SURVEY_URL = "https://www.e-stat.go.jp/stat-search/file-download?statInfId={}&fileKind=1"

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


def _read_survey(year: int) -> tuple[dict[int, dict[str, tuple[float, float]]], dict[str, str]]:
    """調査表の、年度（その年度と前の年度）→ 市町 → (歳入総額, 歳出総額) と、出典の参照。"""
    url = SURVEY_URL.format(SURVEY_IDS[year])
    got = download(url, SURVEY, f"{year}_{SURVEY_IDS[year]}.csv")
    rows = list(csv.reader(io.StringIO(got.body.decode("cp932"))))
    header = [_text(cell) for cell in rows[0]]
    fiscal, code, name, line, revenue, expenditure = (
        header.index(label)
        for label in ("決算年度", "団体コード", "団体名", "行番号", "001:歳入総額", "002:歳出総額")
    )
    out: dict[int, dict[str, tuple[float, float]]] = {year: {}, year - 1: {}}
    for row in rows[1:]:
        # 団体コードは「都道府県2桁＋市区町村3桁＋検査数字」の6桁
        code6 = row[code].strip().zfill(6)  # 北海道から栃木県までは、先頭の0が落ちている
        place = SURVEY_CODES.get(code6[:5], "")
        if not place or place not in _expected(year + 1 - int(row[line])):
            continue
        if _text(row[name]).replace("繩", "縄") != FORMER_NAMES.get(code6[:5], PLACES[place]) or int(row[fiscal]) != year:
            raise ValueError(f"{year}年度の調査表の {place} の行が想定と違います: {row[:10]}")
        by_place = out[year + 1 - int(row[line])]
        if place in by_place:
            raise ValueError(f"{year}年度の調査表に {place} の行が2つあります")
        by_place[place] = (float(row[revenue]), float(row[expenditure]))
    for found_year, by_place in out.items():
        if set(by_place) != _expected(found_year):
            raise ValueError(f"{year}年度の調査表の{found_year}年度に、市町がそろっていません: {_expected(found_year) ^ set(by_place)}")
    return out, source_ref(SURVEY, got, f"地方財政状況調査 市町村分 {year}年度 表02「決算収支の状況」、{SURVEY_IDS[year]}")


def _survey() -> tuple[dict[int, dict[str, tuple[float, float]]], list[dict[str, str]]]:
    """1988〜2002年度の歳入総額と歳出総額。次の年度の表の「前の年度」の行と同じことも確かめる。"""
    values: dict[int, dict[str, tuple[float, float]]] = {}
    refs: list[dict[str, str]] = []
    for year in sorted(SURVEY_IDS):
        found, ref = _read_survey(year)
        if year - 1 in values and values[year - 1] != found[year - 1]:
            different = [place for place in found[year - 1] if values[year - 1].get(place) != found[year - 1][place]]
            if set(different) != RESTATED.get(year - 1, set()):
                raise ValueError(f"{year - 1}年度の値が、次の年度の表と違います: {different}")
        values = {**found, **values, year: found[year]}
        refs.append(ref)
    return values, refs


NAGOYA_URL = "https://www.city.nagoya.jp/_res/projects/default_project/_page_/001/004/088/r6hutuu-suii.xls"
FIRST_SURVEY_YEAR = 1988


def _nagoya() -> tuple[dict[str, dict[int, float]], dict[str, str]]:
    """名古屋市の普通会計の歳入総額・歳出総額（1965年度〜）。決算状況調などと重なる年度は、同じ値になる。"""
    got = download(NAGOYA_URL, NAGOYA, "ordinary_account.xls")
    rows = _rows(got.body)
    header = next(row for row in rows if 1965.0 in row and 1970.0 in row)
    out: dict[str, dict[int, float]] = {}
    for label in LABELS:
        row = next(row for row in rows if label in [_text(cell) for cell in row[:3]])
        out[label] = {
            int(year): value
            for year, value in zip(header, row, strict=True)
            if isinstance(year, float) and year >= 1965 and isinstance(value, float)
        }
    return out, source_ref(NAGOYA, got, "普通会計の歳入・歳出の推移（決算額）の歳入総額・歳出総額")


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
            missing_places = [place for place in names if place in _expected(year) and year not in totals[label][place]]
            if missing_places:
                raise ValueError(f"{year}年度の表に、{label}のない市町があります: {missing_places}")
    survey, survey_refs = _survey()
    for year, by_place in survey.items():
        for place, pair in by_place.items():
            for label, value in zip(LABELS, pair, strict=True):
                if totals[label][place].setdefault(year, value) != value:
                    raise ValueError(f"{place} の{year}年度の{label}が、2つの資料で違います")
    nagoya, nagoya_ref = _nagoya()
    for label, by_year in nagoya.items():
        ours = totals[label]["JP-23100"]
        for year in range(FIRST_SURVEY_YEAR, 2003):  # 調査の表と重なる年度で、同じ会計・同じ単位であることを確かめる
            if by_year.get(year, ours[year]) != ours[year]:
                raise ValueError(f"名古屋市の{year}年度の{label}が、市の表と違います")
        ours |= {year: value for year, value in by_year.items() if year < FIRST_SURVEY_YEAR}
    out: list[Series] = []
    for place, name in PLACES.items():
        early = place == "JP-23100"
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
                    sources=[*survey_refs, *(city_refs if place in CITIES else town_refs), *([nagoya_ref] if early else [])],
                    note="総務省「市町村別決算状況調」（1988〜2001年度と町の2002年度は「地方財政状況調査」）の普通会計の"
                    "決算額（年度、名目、千円）。普通会計は、市どうしを"
                    "比べるために一般会計と一部の特別会計をまとめ直したもので、宝塚市の指標に使っている一般会計とは"
                    "範囲が少し違う。"
                    + ("1965・1970・1975・1980〜1987年度は、名古屋市が公開している普通会計の表の値。" if early else ""),
                    missing_years=missing,
                )
            )
    return out

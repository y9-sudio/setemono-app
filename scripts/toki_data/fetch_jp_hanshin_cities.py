"""宝塚市の隣の5つの市（尼崎・西宮・芦屋・伊丹・川西）の人口・世帯数・決算・震災の被害を作る（P12）。

宝塚市の値は市の統計書などから作っている（fetch_jp_takarazuka.py）。ほかの市は統計書の利用条件が市ごとに違うので、
国と兵庫県の公開データを軸にし、CC BY で公開されている西宮市統計書だけを市の資料として使う。

- 人口：
  - 1950・1955・1960・1965年：国勢調査の報告書（e-Stat の PDF）。スキャンした画像で文字を取り出せないので、
    表を目で読んだ値をこのファイルに書き、「増加数」の列との引き算が合うことを確かめている。
    1950年は1955年10月1日の区域に、1960年は1965年10月1日の区域に組み替えた値（元の表の「組替」の列）。
  - 1970〜2005年（5年ごと）：兵庫県「市区町別主要統計指標」推移編（国勢調査）。
  - 2010〜2025年（毎年）：兵庫県「兵庫県推計人口」時系列（10月1日。国勢調査の年は国勢調査の値）。
  - 西宮市の1951〜2009年（毎年）：西宮市統計書 表2-1。
- 世帯数：1970年から（西宮市は1951年から）。1965年より前の市の世帯数は、使える表がまだ見つかっていない。
- 普通会計の歳入・歳出（決算）：総務省「市町村別決算状況調」（2002〜2024年度）。
- 震災の住宅の被害：fetch_jp_municipal_housing.py で作る。

値のない年は埋めない（ルール1）。data/TODO.md に書く。
"""

from __future__ import annotations

import io
import re
from typing import Any

import openpyxl
import xlrd

from . import documents
from .common import (
    HANSHIN_CITIES,
    Downloaded,
    Series,
    download,
    make_points,
    source_ref,
    to_halfwidth_digits,
)

NEIGHBOURS = {place: name for place, name in HANSHIN_CITIES.items() if place != "JP-28214"}

CENSUS = "jp-stat-census"
HYOGO_TRENDS = "jp-hyogo-municipal-indicators"
HYOGO_ESTIMATES = "jp-hyogo-population-estimates"
NISHINOMIYA_BOOK = "jp-nishinomiya-statistical-book"
FINANCE = "jp-mic-municipal-finance"

HYOGO_TRENDS_URL = "https://web.pref.hyogo.lg.jp/kk11/documents/1-2jinkousetai.xlsx"
HYOGO_ESTIMATES_URL = (
    "https://web.pref.hyogo.lg.jp/kk11/jinkou-tochitoukei/documents/jinkou-jikeiretu.xlsx"
)
NISHINOMIYA_URL = (
    "https://www.nishi.or.jp/shisei/tokei/tokeikankobutsu/tokeisho.files/R07-02-jinkou.xlsx"
)

# 国勢調査の報告書（PDF）の表：市 → (あとの年の人口, 前の年の人口（組替）, 増加数)
CENSUS_BOOKS: dict[tuple[int, int], tuple[str, str, dict[str, tuple[int, int, int]]]] = {
    (1955, 1950): (
        "000007914624",
        "昭和30年国勢調査 第12表「都道府県市区郡町村別人口，人口増加数（昭和25年～30年）」兵庫県（146ページ）",
        {
            "JP-28202": (335513, 279264, 56249),
            "JP-28204": (210179, 168319, 41860),
            "JP-28206": (50960, 42951, 8009),
            "JP-28207": (68982, 59838, 9144),
            "JP-28217": (35158, 32555, 2603),
        },
    ),
    (1965, 1960): (
        "000007917097",
        "昭和40年国勢調査 第17表「市区町村・人口集中地区別人口，人口増加数（昭和35年～40年）」兵庫県（150ページ）",
        {
            "JP-28202": (500990, 405955, 95035),
            "JP-28204": (336873, 262608, 74265),
            "JP-28206": (63195, 57050, 6145),
            "JP-28207": (121380, 86455, 34925),
            "JP-28217": (61282, 41916, 19366),
        },
    ),
}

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

FIRST_YEAR = 1950
Values = dict[str, dict[int, float]]
Refs = list[dict[str, str]]


def _rows(body: bytes) -> list[list[Any]]:
    """Excel（xls・xlsx）の最初のシートの行。"""
    if body.startswith(b"PK"):
        sheet = openpyxl.load_workbook(io.BytesIO(body), read_only=True, data_only=True).worksheets[0]
        return [list(row) for row in sheet.iter_rows(values_only=True)]
    old = xlrd.open_workbook(file_contents=body).sheet_by_index(0)
    return [old.row_values(r) for r in range(old.nrows)]


def _text(cell: object) -> str:
    return "" if cell is None else documents.normalize(str(cell))


def _census_books() -> tuple[Values, Refs]:
    population: Values = {place: {} for place in NEIGHBOURS}
    refs: Refs = []
    for (year, before), (stat_id, table, cities) in CENSUS_BOOKS.items():
        got = download(
            f"https://www.e-stat.go.jp/stat-search/file-download?statInfId={stat_id}&fileKind=2",
            CENSUS,
            f"{year}_population_{stat_id}.pdf",
        )
        if not got.body.startswith(b"%PDF"):
            raise ValueError(f"{table} が PDF ではありません")
        if set(cities) != set(NEIGHBOURS):
            raise ValueError(f"{table} の市がそろっていません")
        for place, (value, value_before, increase) in cities.items():
            if value - value_before != increase:
                raise ValueError(f"{table} の {place} の増加数が合いません（読み間違い）")
            population[place][year] = float(value)
            population[place][before] = float(value_before)
        refs.append(source_ref(CENSUS, got, f"{table}、{stat_id}"))
    return population, refs


def _hyogo_trends() -> tuple[Values, Values, Downloaded]:
    """1970〜2005年の国勢調査の人口・世帯数（5年ごと）。"""
    got = download(HYOGO_TRENDS_URL, HYOGO_TRENDS, "1-2jinkousetai.xlsx")
    book = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)
    out: list[Values] = []
    for sheet_name, unit in (("総人口", "人"), ("世帯数", "世帯")):
        rows = [list(row) for row in book[sheet_name].iter_rows(values_only=True)]
        columns: dict[int, int] = {}
        for column, cell in enumerate(rows[2]):
            found = re.fullmatch(rf"{sheet_name}(\d{{4}})年", _text(cell))
            if found:
                columns[int(found[1])] = column
        if sorted(columns) != list(range(1970, 2021, 5)):
            raise ValueError(f"{sheet_name} の年の列が想定と違います: {sorted(columns)}")
        if any(_text(rows[4][column]) != unit for column in columns.values()):
            raise ValueError(f"{sheet_name} の単位が {unit} ではありません")
        values: Values = {}
        for place, name in NEIGHBOURS.items():
            [row] = [r for r in rows if _text(r[0]) == place[-3:] and _text(r[1]) == name]
            # 1970〜1980年は見出しが2列分に結合されていて、値は右の列に入っている
            values[place] = {
                year: float(row[column] if row[column] is not None else row[column + 1])
                for year, column in columns.items()
                if year <= 2005
            }
        out.append(values)
    return out[0], out[1], got


def _hyogo_estimates() -> tuple[Values, Values, Downloaded]:
    """2010〜2025年の10月1日の推計人口・世帯数（国勢調査の年は国勢調査の値）。"""
    got = download(HYOGO_ESTIMATES_URL, HYOGO_ESTIMATES, "jinkou-jikeiretu.xlsx")
    book = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)
    rows = [list(row[:10]) for row in book["兵庫県推計人口"].iter_rows(values_only=True)]
    heading = [_text(cell) for cell in rows[3]]
    wanted = {1: "西暦", 4: "月", 5: "市町コード", 6: "市区町名", 7: "世帯数", 9: "人口"}
    if any(heading[column] != label for column, label in wanted.items()) or _text(rows[6][8]) != "総数":
        raise ValueError(f"兵庫県推計人口の列が想定と違います: {heading}")
    population: Values = {place: {} for place in NEIGHBOURS}
    households: Values = {place: {} for place in NEIGHBOURS}
    for row in rows[7:]:
        place = f"JP-{_text(row[5])}"
        if place not in NEIGHBOURS or row[4] != 10 or not 2010 <= int(row[1]) <= 2025:
            continue
        year = int(row[1])
        if _text(row[6]) != NEIGHBOURS[place] or year in population[place]:
            raise ValueError(f"兵庫県推計人口の {place} {year}年の行が想定と違います")
        population[place][year] = float(row[8])  # 総数の列（見出し「人口」の1つ左）
        households[place][year] = float(row[7])
    for place in NEIGHBOURS:
        if sorted(population[place]) != list(range(2010, 2026)):
            raise ValueError(f"兵庫県推計人口の {place} の年がそろっていません")
    return population, households, got


def _nishinomiya_number(cell: object) -> float:
    """統計書の数字（文字のセルが多く、「1」が小文字の「l」のところや、注の記号「a)」がつくところがある）。"""
    return float(re.sub(r"^[a-z]\)", "", _text(cell)).replace(",", "").replace("l", "1"))


def _nishinomiya() -> tuple[dict[int, float], dict[int, float], Downloaded]:
    """西宮市統計書 表2-1 の1951〜2009年（今の市の区域になった1951年から）の人口・世帯数。"""
    got = download(NISHINOMIYA_URL, NISHINOMIYA_BOOK, "R07-02-jinkou.xlsx")
    book = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)
    rows = [list(row[:12]) for row in book["1"].iter_rows(values_only=True)]
    if _text(rows[0][0]) != "2-1人口の推移" or _text(rows[6][3]) != "世帯数":
        raise ValueError("西宮市統計書の表2-1が想定と違います")
    population: dict[int, float] = {}
    households: dict[int, float] = {}
    offsets = {"明治": 1867, "大正": 1911, "昭和": 1925, "平成": 1988, "令和": 2018}
    era: str | None = None
    for row in rows[9:]:
        found = re.match(r"(明治|大正|昭和|平成|令和)?(元|\d+)年?(?:[a-z]\))?※?$", to_halfwidth_digits(_text(row[0])))
        if found is None or row[5] is None:
            continue
        era = found[1] or era
        if era is None:
            continue
        year = offsets[era] + (1 if found[2] == "元" else int(found[2]))
        if not 1951 <= year <= 2009:
            continue
        if year in population:
            raise ValueError(f"西宮市統計書の{year}年の行が2つあります")
        population[year] = _nishinomiya_number(row[5])
        households[year] = _nishinomiya_number(row[3])
    if sorted(population) != list(range(1951, 2010)):
        raise ValueError("西宮市統計書の表2-1の年がそろっていません")
    return population, households, got


NISHINOMIYA_REF = "西宮市統計書（令和7年版）表2-1 人口の推移（1951〜2009年）"


def _population_series() -> list[Series]:
    old, old_refs = _census_books()
    trend_population, trend_households, trends = _hyogo_trends()
    new_population, new_households, estimates = _hyogo_estimates()
    nishi_population, nishi_households, nishi = _nishinomiya()
    # 出典どうしで、同じ国勢調査の値が合うことを確かめる
    for year in (1970, 1975, 1980, 1985, 1990, 1995, 2000, 2005):
        if nishi_population[year] != trend_population["JP-28204"][year]:
            raise ValueError(f"西宮市の{year}年の人口が、市の統計書と県の資料で違います")
    for year in (1955, 1960):
        if nishi_population[year] != old["JP-28204"][year]:
            raise ValueError(f"西宮市の{year}年の人口が、市の統計書と国勢調査で違います")

    trends_ref = source_ref(HYOGO_TRENDS, trends, "推移編「1 人口・世帯」（1970〜2005年）")
    estimates_ref = source_ref(HYOGO_ESTIMATES, estimates, "兵庫県推計人口（2010〜2025年の各年10月1日）")
    nishi_ref = source_ref(NISHINOMIYA_BOOK, nishi, NISHINOMIYA_REF)
    out: list[Series] = []
    for place, name in NEIGHBOURS.items():
        is_nishinomiya = place == "JP-28204"
        population = {**old[place], **trend_population[place], **new_population[place]}
        households = {**trend_households[place], **new_households[place]}
        if is_nishinomiya:
            population = {1950: old[place][1950], **nishi_population, **new_population[place]}
            households = {**nishi_households, **new_households[place]}
        recent = (
            "2010年からは兵庫県推計人口の10月1日の値（国勢調査の年は国勢調査の値。その間の年は、次の国勢調査の"
            "結果に合うように県が補正した値）。"
        )
        if is_nishinomiya:
            before = (
                "1950年は国勢調査（1955年10月1日の区域に組み替えた値）、1951〜2009年は西宮市統計書の値"
                "（国勢調査の年は国勢調査、それ以外の年は市の推計人口）。"
            )
            refs = [old_refs[0], nishi_ref, estimates_ref]
            household_note = (
                "1951〜2009年は西宮市統計書の値。1980年の国勢調査からは、会社などの独身寮に住む人を1人1世帯と"
                "数えるので、それより前（1棟を1世帯）とは数え方が違う。"
            )
            household_refs = [nishi_ref, estimates_ref]
        else:
            before = (
                "2005年までは国勢調査の年（5年ごと）だけの値で、間の年は値がない。1950年は1955年10月1日の区域に、"
                "1960年は1965年10月1日の区域に組み替えた値。"
            )
            refs = [*old_refs, trends_ref, estimates_ref]
            household_note = "2005年までは国勢調査の年（5年ごと）だけの値。1965年より前の値はまだない。"
            household_refs = [trends_ref, estimates_ref]
        for key, title, unit, values, note, sources in (
            ("population", f"{name}の人口", "人", population, before + recent, refs),
            ("households", f"{name}の世帯数", "世帯", households, household_note + recent, household_refs),
        ):
            points, missing = make_points(values, year_from=FIRST_YEAR)
            out.append(
                Series(
                    id=f"{place.lower()}.{key}",
                    place=place,
                    title=title,
                    unit=unit,
                    period="calendar_year",
                    aggregation="point_in_time",
                    reference_date="10-01",
                    price_basis={"kind": "not_applicable"},
                    points=points,
                    sources=sources,
                    note="各年10月1日現在。" + note,
                    missing_years=missing,
                )
            )
    return out


def _finance_series() -> list[Series]:
    revenue: Values = {place: {} for place in NEIGHBOURS}
    expenditure: Values = {place: {} for place in NEIGHBOURS}
    refs: Refs = []
    for year, url in FINANCE_URLS.items():
        extension = url.rsplit(".", 1)[1].lower()
        got = download(url, FINANCE, f"{year}_cities.{extension}")
        rows = _rows(got.body)
        head = [[_text(cell) for cell in row] for row in rows[:12]]
        if not any("単位千円" in cell for row in head for cell in row):
            raise ValueError(f"{year}年度の表に単位（千円）の表記がありません")
        header = next(row for row in head if "歳入総額" in row and "歳出総額" in row)
        revenue_column, expenditure_column = header.index("歳入総額"), header.index("歳出総額")
        by_name: dict[str, list[list[Any]]] = {}
        for row in rows:
            for cell in row:
                if _text(cell) in NEIGHBOURS.values():
                    by_name.setdefault(_text(cell), []).append(row)
        for place, name in NEIGHBOURS.items():
            [row] = by_name[name]  # 同じ名前の市はほかの県にない。2行あれば止まる
            revenue[place][year] = float(row[revenue_column])
            expenditure[place][year] = float(row[expenditure_column])
        refs.append(source_ref(FINANCE, got, f"{year}年度 市町村別決算状況調 都市別 概況（{url}）"))
    out: list[Series] = []
    for place, name in NEIGHBOURS.items():
        for key, label, values in (
            ("ordinary_account_revenue", "歳入", revenue[place]),
            ("ordinary_account_expenditure", "歳出", expenditure[place]),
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
                    sources=refs,
                    note="総務省「市町村別決算状況調」の普通会計の決算額（年度、名目、千円）。普通会計は、市どうしを"
                    "比べるために一般会計と一部の特別会計をまとめ直したもので、宝塚市の指標に使っている一般会計とは"
                    "範囲が少し違う。",
                    missing_years=missing,
                )
            )
    return out


def build() -> list[Series]:
    return [*_population_series(), *_finance_series()]

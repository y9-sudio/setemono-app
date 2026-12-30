"""大阪府の舞台の市町（北摂の7市3町と大阪市）の人口・世帯数を作る（P13）。

大阪府のホームページは無断での転載を認めていないので、府の推計人口（毎年）は使わない。国勢調査（5年ごと）を軸にし、
自由に使える形で公開されている市の資料（大阪市・豊中市・摂津市）だけを足す。

- 人口：
  - 1950〜1975年：国勢調査の報告書（e-Stat の PDF）。スキャンした画像で文字を取り出せないので、表を目で読んだ値を
    このファイルに書き、「増加数」の列との引き算が合うことを確かめている。
  - 1980〜2020年：国勢調査 時系列データ 第6表（fetch_jp_census_municipal.py と同じファイル）。
  - 2025年：国勢調査「都道府県・市区町村別の主な結果」。
  - 豊中市の1955年からの毎年：豊中市統計書。
- 世帯数：1995・2000年と、2005年からの国勢調査。大阪市は1950年から、豊中市は1955年から、摂津市は1950年から
  （それぞれ市の資料）。ほかの8市町の1980〜1990年は、統計ダッシュボードの国勢調査の値（P14）。1975年より前の世帯数は、
  使える表がまだ見つかっていない（data/TODO.md）。

値のない年は埋めない（ルール1）。
"""

from __future__ import annotations

import io
import re
from typing import Any

import openpyxl
import xlrd

from . import documents
from . import fetch_jp_stat_dashboard as dashboard
from .common import Downloaded, Series, download, make_points, places_in, source_ref
from .fetch_jp_census_municipal import fetch_file

PLACES = {place: name for place, name in places_in("27").items() if place != "JP-27140"}  # 堺市は fetch_jp_census_cities.py
OSAKA, TOYONAKA, SETTSU = "JP-27100", "JP-27203", "JP-27224"
TOYONO, NOSE, MINOH = "JP-27321", "JP-27322", "JP-27220"

CENSUS = "jp-stat-census"
OSAKA_TABLE = "jp-osaka-city-census-trend"
TOYONAKA_BOOK = "jp-toyonaka-statistical-book"
SETTSU_BOOK = "jp-settsu-statistical-book"

OSAKA_URL = (
    "https://www.city.osaka.lg.jp/hodoshiryo/cmsfiles/contents/0000683/683542/"
    "02_R7kokusei-kakuhou-toukeihyou2.pdf"
)
TOYONAKA_URL = (
    "https://www.city.toyonaka.osaka.jp/joho/toukei_joho/toukeisho/tokei/R7_toukeisho.files/R7-02.xlsx"
)
SETTSU_URL = "https://www.city.settsu.osaka.jp/material/files/group/53/7kokuseityousa.xls"
CENSUS_1995_URL = "https://www.stat.go.jp/data/kokusei/1995/zuhyou/051327.xls"
ESTAT = "https://www.e-stat.go.jp/stat-search/file-download?statInfId={}&fileKind={}"

FIRST_YEAR = 1950
Values = dict[str, dict[int, float]]
Refs = list[dict[str, str]]

# 国勢調査の報告書（PDF）の表：(その年, 前の年) → (番号, 表の名前, 市町 → (その年の人口, 前の年の人口（組替）, 増加数))
CENSUS_BOOKS: dict[tuple[int, int], tuple[str, str, dict[str, tuple[int, int, int]]]] = {
    (1955, 1950): (
        "000007914624",
        "昭和30年国勢調査 第12表「都道府県市区郡町村別人口，人口増加数（昭和25年～30年）」大阪府（143〜144ページ）",
        {
            "JP-27203": (127678, 102304, 25374),
            "JP-27204": (50073, 45177, 4896),
            "JP-27205": (88458, 79592, 8866),
            "JP-27207": (54028, 49473, 4555),
            "JP-27211": (51014, 45246, 5768),
            "JP-27301": (8758, 8160, 598),
        },
    ),
    (1965, 1960): (
        "000007917097",
        "昭和40年国勢調査 第17表「市区町村・人口集中地区別人口，人口増加数（昭和35年～40年）」大阪府（146ページ）",
        {
            "JP-27203": (291936, 199065, 92871),
            "JP-27204": (82478, 59688, 22790),
            "JP-27205": (196779, 116795, 79984),
            "JP-27207": (130735, 79043, 51692),
            "JP-27211": (115136, 71859, 43277),
            "JP-27220": (43851, 34249, 9602),
            "JP-27224": (43479, 24360, 19119),  # 摂津市になる前の三島町
            "JP-27301": (12939, 9173, 3766),
            "JP-27321": (3680, 3758, -78),  # 豊能町になる前の東能勢村
            "JP-27322": (9906, 10467, -561),
        },
    ),
    (1975, 1970): (
        "000007915401",
        "昭和50年国勢調査 第16表「市区町村・人口集中地区別人口，人口増加数（昭和45年～50年）」大阪府（118ページ）",
        {
            "JP-27203": (398384, 368498, 29886),
            "JP-27204": (100268, 94333, 5935),
            "JP-27205": (300956, 259619, 41337),
            "JP-27207": (330570, 231129, 99441),
            "JP-27211": (210286, 163545, 46741),
            "JP-27220": (79621, 57414, 22207),
            "JP-27224": (76704, 60116, 16588),
            "JP-27301": (22404, 16873, 5531),
            "JP-27321": (7090, 4930, 2160),
            "JP-27322": (9749, 9521, 228),
        },
    ),
}
# 能勢町になる前の4つの村（1955年の表）：名前 → (1955年の人口, 1950年の人口（組替）, 増加数, 面積 km²)。
# 面積の合計が1965年の能勢町の面積（98.56 km²）と同じなので、合計を同じ区域の人口として使う
NOSE_VILLAGES = {
    "東郷村": (2397, 2504, -107, 15.33),
    "歌垣村": (2035, 2058, -23, 12.89),
    "田尻村": (992, 1034, -42, 6.97),
    "西能勢村": (6002, 6461, -459, 63.37),
}
NOSE_AREA = 98.56

# 「都道府県・市区町村別の主な結果」：年 → (番号, 人口の列, 世帯総数の列, 前回の世帯総数（組替）の列, 地域の列)
MAIN_TABLES: dict[int, tuple[str, int, int, int, int]] = {
    2010: ("000012777573", 8, 40, 43, 1),
    2015: ("000031594311", 8, 40, 43, 1),
    2020: ("000032143614", 4, 35, 38, 1),
    2025: ("000040507382", 4, 35, 38, 1),
}
HOUSEHOLDS_2000 = "000000030DDD"


def _text(cell: object) -> str:
    return "" if cell is None else documents.normalize(str(cell))


def _sheet_rows(body: bytes, sheet: str | None = None) -> list[list[Any]]:
    """Excel（xls・xlsx）のシート（指定がなければ最初）の行。"""
    if body.startswith(b"PK"):
        book = openpyxl.load_workbook(io.BytesIO(body), read_only=True, data_only=True)
        found = book[sheet] if sheet is not None else book.worksheets[0]
        return [list(row) for row in found.iter_rows(values_only=True)]
    old_book = xlrd.open_workbook(file_contents=body)
    old = old_book.sheet_by_name(sheet) if sheet is not None else old_book.sheet_by_index(0)
    return [old.row_values(r) for r in range(old.nrows)]


def _census_books() -> tuple[Values, Refs]:
    population: Values = {place: {} for place in PLACES}
    refs: Refs = []
    for (year, before), (stat_id, table, cities) in CENSUS_BOOKS.items():
        got = download(ESTAT.format(stat_id, 2), CENSUS, f"{year}_population_{stat_id}.pdf")
        if not got.body.startswith(b"%PDF"):
            raise ValueError(f"{table} が PDF ではありません")
        for place, (value, value_before, increase) in cities.items():
            if value - value_before != increase:
                raise ValueError(f"{table} の {place} の増加数が合いません（読み間違い）")
            population[place][year] = float(value)
            population[place][before] = float(value_before)
        refs.append(source_ref(CENSUS, got, f"{table}、{stat_id}"))
    for name, (value, value_before, increase, _) in NOSE_VILLAGES.items():
        if value - value_before != increase:
            raise ValueError(f"{name} の増加数が合いません（読み間違い）")
    if abs(sum(row[3] for row in NOSE_VILLAGES.values()) - NOSE_AREA) > 0.005:
        raise ValueError("能勢町になる前の村の面積の合計が、能勢町の面積と合いません")
    population[NOSE][1955] = float(sum(row[0] for row in NOSE_VILLAGES.values()))
    population[NOSE][1950] = float(sum(row[1] for row in NOSE_VILLAGES.values()))
    return population, refs


def _census_trend() -> tuple[Values, Refs]:
    """1980〜2020年の国勢調査の人口（時系列データ 第6表。原数値）。"""
    got = fetch_file("27")
    book = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)
    population: Values = {place: {} for place in PLACES}
    for sheet in book.worksheets:
        if "不詳補完値" in sheet.title:
            continue
        for row in sheet.iter_rows(values_only=True):
            place = f"JP-{_text(row[2])}"
            if place not in PLACES:
                continue
            year = int(str(row[0]).removesuffix("年"))
            if year in population[place]:
                raise ValueError(f"{place} の {year}年の行が2つあります")
            population[place][year] = float(row[4])
    if any(sorted(values) != list(range(1980, 2021, 5)) for values in population.values()):
        raise ValueError("時系列データ 第6表（大阪府）の年がそろっていません")
    return population, [source_ref(CENSUS, got, "国勢調査 時系列データ 第6表（大阪府、da0627.xlsx）の総人口")]


def _main_tables() -> tuple[Values, Values, Refs]:
    """「都道府県・市区町村別の主な結果」の人口と世帯総数（2010〜2025年）。2005年の世帯総数は2010年の表の組替の値。"""
    population: Values = {place: {} for place in PLACES}
    households: Values = {place: {} for place in PLACES}
    refs: Refs = []
    for year, (stat_id, people, houses, houses_before, area) in MAIN_TABLES.items():
        got = download(ESTAT.format(stat_id, 0), CENSUS, f"{year}_main_{stat_id}")
        rows = _sheet_rows(got.body)
        heading = ["".join(_text(row[c]) for row in rows[:10] if len(row) > c) for c in range(houses_before + 1)]
        if "世帯" not in heading[houses] or "組替" not in heading[houses_before] or "総数" not in heading[people]:
            raise ValueError(f"{year}年の主な結果の列が想定と違います")
        found = 0
        for row in rows:
            place = f"JP-{_text(row[area])[:5]}"
            if place not in PLACES:
                continue
            if PLACES[place] not in "".join(_text(cell) for cell in row[:8]):
                raise ValueError(f"{year}年の主な結果の {place} の名前が違います")
            found += 1
            population[place][year] = float(row[people])
            households[place][year] = float(row[houses])
            if year == 2010:
                households[place][2005] = float(row[houses_before])
            elif households[place][year - 5] != float(row[houses_before]):
                raise ValueError(f"{place} の{year - 5}年の世帯数が、次の国勢調査の組替の値と違います")
        if found != len(PLACES):
            raise ValueError(f"{year}年の主な結果に、市町がそろっていません")
        refs.append(source_ref(CENSUS, got, f"{year}年国勢調査 都道府県・市区町村別の主な結果、{stat_id}"))
    return population, households, refs


def _households_1995_2000() -> tuple[Values, Values, Refs]:
    population: Values = {place: {} for place in PLACES}
    households: Values = {place: {} for place in PLACES}
    first = download(CENSUS_1995_URL, CENSUS, "1995_051327.xls")
    rows = _sheet_rows(first.body)
    if "平成7年国勢調査" not in _text(rows[0][0]) or [_text(c) for c in rows[2][2:4]] != ["人口", "世帯数"]:
        raise ValueError("1995年の表が想定と違います")
    for row in rows[3:]:
        place = f"JP-{_text(row[0])[:5]}"
        if place in PLACES:
            if _text(row[1]) != PLACES[place]:
                raise ValueError(f"1995年の表の {place} の名前が違います: {row[1]}")
            population[place][1995], households[place][1995] = float(row[2]), float(row[3])
    second = download(ESTAT.format(HOUSEHOLDS_2000, 0), CENSUS, "2000_a003_27.xls")
    rows = _sheet_rows(second.body)
    if "男女別人口及び世帯の種類" not in "".join(_text(c) for row in rows[:6] for c in row):
        raise ValueError("2000年の表が想定と違います")
    for row in rows[12:]:
        code = _text(row[1])
        place = f"JP-{code[:5]}"
        if place in PLACES and code == f"{place.removeprefix('JP-')}00":
            if _text(row[9]) != PLACES[place]:
                raise ValueError(f"2000年の表の {place} の名前が違います: {row[9]}")
            population[place][2000], households[place][2000] = float(row[12]), float(row[15])
    for values in (population, households):
        if any(sorted(by_year) != [1995, 2000] for by_year in values.values()):
            raise ValueError("1995・2000年の世帯数の市町がそろっていません")
    return population, households, [
        source_ref(CENSUS, first, f"平成7年国勢調査 確定人口及び世帯数 大阪府（{CENSUS_1995_URL}）"),
        source_ref(CENSUS, second, f"平成12年国勢調査 第2表「男女別人口及び世帯の種類別世帯数」大阪府、{HOUSEHOLDS_2000}"),
    ]


ERAS = {"昭和": 1925, "平成": 1988, "令和": 2018}


def _osaka_city() -> tuple[dict[int, float], dict[int, float], Downloaded]:
    """大阪市の長い期間の表（現在の市域の列）。国勢調査の年だけを使う（1950年から）。"""
    got = download(OSAKA_URL, OSAKA_TABLE, "02_R7kokusei-kakuhou-toukeihyou2.pdf")
    text = documents.pdf_text(got.body)
    if "大阪市の国勢調査結果及び人口調査結果の推移" not in documents.normalize(text):
        raise ValueError("大阪市の表の題が想定と違います")
    population: dict[int, float] = {}
    households: dict[int, float] = {}
    offset: int | None = None
    for line in text.splitlines():
        cells = line.split()
        if len(cells) < 12:
            continue
        found = re.fullmatch(r"(大正|昭和|平成|令和)?(\d+)年", documents.normalize(cells[0]))
        if found is None:
            continue
        if found[1] is not None:
            offset = ERAS.get(found[1])
        if offset is None or "国勢調査" not in line and "〃" not in line:
            continue
        year = offset + int(found[2])
        if year < FIRST_YEAR:
            continue
        # 年・面積・調査当時の市域（世帯数・人口・男・女・性比・1世帯人員・密度）・現在の市域（世帯数・人口・男・女…）
        houses, people, men, women = (float(cell.replace(",", "")) for cell in cells[9:13])
        if men + women != people:
            raise ValueError(f"大阪市の{year}年の男女の合計が合いません")
        population[year], households[year] = people, houses
    if sorted(population) != list(range(1950, 2026, 5)):
        raise ValueError(f"大阪市の表の年がそろっていません: {sorted(population)}")
    return population, households, got


def _toyonaka() -> tuple[dict[int, float], dict[int, float], Downloaded]:
    """豊中市統計書「6 人口の変遷」の1955〜2024年（今の市の区域になった1955年から）。"""
    got = download(TOYONAKA_URL, TOYONAKA_BOOK, "R7-02.xlsx")
    rows = _sheet_rows(got.body, "6")
    if _text(rows[0][0]) != "6人口の変遷" or [_text(c) for c in rows[7][:3]] != ["年次", "世帯数", "人口"]:
        raise ValueError("豊中市統計書の「人口の変遷」が想定と違います")
    population: dict[int, float] = {}
    households: dict[int, float] = {}
    for row in rows[8:]:
        found = re.fullmatch(r"(昭和|平成|令和)(元|\d+)年", _text(row[0]))
        if found is None:
            continue
        year = ERAS[found[1]] + (1 if found[2] == "元" else int(found[2]))
        if not 1955 <= year <= 2024:
            continue
        population[year] = float(row[2])
        if isinstance(row[1], (int, float)):  # 1961〜1964年は「…」（資料なし）
            households[year] = float(row[1])
    if sorted(population) != list(range(1955, 2025)):
        raise ValueError("豊中市統計書の「人口の変遷」の年がそろっていません")
    return population, households, got


def _settsu() -> tuple[dict[int, float], dict[int, float], Downloaded]:
    """摂津市統計要覧「国勢調査世帯数、男女別人口推移」（1950年から。合併前は味舌・味生・鳥飼の3つの村の合計）。"""
    got = download(SETTSU_URL, SETTSU_BOOK, "7kokuseityousa.xls")
    rows = _sheet_rows(got.body, "国勢調査【11】")
    if "国勢調査世帯数、男女別人口推移" not in _text(rows[2][0]) or _text(rows[3][3]) != "世帯数":
        raise ValueError("摂津市統計要覧の表が想定と違います")
    population: dict[int, float] = {}
    households: dict[int, float] = {}
    for row in rows[6:]:
        found = re.fullmatch(r"(昭和|平成|令和)(\d+)年", _text(row[1]))
        if found is None or not _text(row[0]).startswith("第"):
            continue
        year = ERAS[found[1]] + int(found[2])
        if year < FIRST_YEAR:
            continue
        if row[5] + row[6] != row[4]:
            raise ValueError(f"摂津市の{year}年の男女の合計が合いません")
        households[year], population[year] = float(row[3]), float(row[4])
    if not set(range(1950, 2016, 5)) <= set(population):
        raise ValueError(f"摂津市統計要覧の表の年がそろっていません: {sorted(population)}")
    return population, households, got


def _same(label: str, a: dict[int, float], b: dict[int, float], years: tuple[int, ...]) -> None:
    for year in years:
        if a[year] != b[year]:
            raise ValueError(f"{label} の{year}年の値が、市の資料（{a[year]}）と国勢調査（{b[year]}）で違います")


def _dashboard_households(place: str, census: dict[int, float]) -> tuple[dict[int, float], dict[str, str]]:
    """統計ダッシュボードの国勢調査の世帯数の1980〜1990年。1995年からの値が、今の値と同じことを確かめる。"""
    observations, got = dashboard.read(place)
    values = observations[dashboard.HOUSEHOLDS]
    _same(f"{place} の世帯数", values, census, tuple(range(1995, 2026, 5)))
    return {year: values[year] for year in (1980, 1985, 1990)}, dashboard.ref(
        got, dashboard.HOUSEHOLDS, place, "世帯数"
    )


BEFORE_NOTES = {
    "JP-27204": "1950年は1955年10月1日の区域に、1960年は1965年10月1日の区域に、1970年は1975年10月1日の区域に組み替えた値。",
    TOYONO: "1960〜1975年は、豊能町になる前の東能勢村の値。1955年より前は、合併前の村の区域が今と違うので入れていない。",
    NOSE: "1950・1955年は、合併して能勢町になる前の4つの村（東郷・歌垣・田尻・西能勢）の合計"
    "（面積の合計が今の能勢町と同じことを確かめた）。",
    MINOH: "1955年より前は、合併前の町村の区域が今と違うので入れていない。",
}


def build() -> list[Series]:
    books, book_refs = _census_books()
    trend, trend_refs = _census_trend()
    main_population, main_households, main_refs = _main_tables()
    middle_population, middle_households, middle_refs = _households_1995_2000()
    osaka_population, osaka_households, osaka = _osaka_city()
    toyonaka_population, toyonaka_households, toyonaka = _toyonaka()
    settsu_population, settsu_households, settsu = _settsu()
    for place in PLACES:
        _same(place, trend[place], main_population[place], (2010, 2015, 2020))
        _same(place, trend[place], middle_population[place], (1995, 2000))
    # 市の資料と国勢調査の表で、同じ年の値が合うことを確かめる
    _same("大阪市の人口", osaka_population, {**trend[OSAKA], **main_population[OSAKA]}, (*range(1980, 2026, 5),))
    census_households = {place: {**middle_households[place], **main_households[place]} for place in PLACES}
    _same("大阪市の世帯数", osaka_households, census_households[OSAKA], (*range(1995, 2026, 5),))
    _same("豊中市の人口", toyonaka_population, {**books[TOYONAKA], **trend[TOYONAKA]}, (1955, *range(1960, 2021, 5)))
    _same("豊中市の世帯数", toyonaka_households, census_households[TOYONAKA], (*range(1995, 2021, 5),))
    _same("摂津市の人口", settsu_population, {**books[SETTSU], **trend[SETTSU]}, (1960, 1965, 1975, *range(1980, 2016, 5)))
    _same("摂津市の世帯数", settsu_households, census_households[SETTSU], (*range(1995, 2016, 5),))

    osaka_ref = source_ref(OSAKA_TABLE, osaka, "大阪市の国勢調査結果及び人口調査結果の推移（現在の市域）")
    toyonaka_ref = source_ref(TOYONAKA_BOOK, toyonaka, "豊中市統計書（令和7年版）6 人口の変遷（1955〜2024年）")
    settsu_ref = source_ref(SETTSU_BOOK, settsu, "摂津市統計要覧 第3章 国勢調査【11】国勢調査世帯数、男女別人口推移")
    out: list[Series] = []
    for place, name in PLACES.items():
        population = {**books[place], **trend[place], 2025: main_population[place][2025]}
        population_refs = [*book_refs, *trend_refs, main_refs[-1]]
        households = census_households[place]
        household_refs = [*middle_refs, *main_refs]
        every_five = "国勢調査の年（5年ごと）だけの値で、間の年は値がない。"
        areas = BEFORE_NOTES.get(
            place,
            "1950年は1955年10月1日の区域に、1960年は1965年10月1日の区域に、1970年は1975年10月1日の区域に組み替えた値。"
            "1955年は、そのあとの合併より前の区域。",
        )
        population_note = every_five + areas
        household_note = (
            every_five + "1980〜1990年は統計ダッシュボードの値。1980年は、市の資料と比べられるほかの市では"
            "市の資料より最大1%ほど少ないので、数え方が少し違うとみられる。1975年より前の値はまだない。"
        )
        if place == OSAKA:
            population, households = osaka_population, osaka_households
            population_refs = household_refs = [osaka_ref]
            population_note = household_note = every_five + "1950年は今の市域に組み替えた値。"
        elif place == TOYONAKA:
            population = {1950: books[place][1950], **toyonaka_population, 2025: main_population[place][2025]}
            households = {**toyonaka_households, 2025: census_households[place][2025]}
            population_refs = [book_refs[0], toyonaka_ref, main_refs[-1]]
            household_refs = [toyonaka_ref, main_refs[-1]]
            population_note = (
                "1950年は国勢調査（1955年10月1日の区域に組み替えた値）、1955〜2024年は豊中市統計書の値（国勢調査の年は"
                "国勢調査、1956〜1959年は住民登録、ほかの年は国勢調査をもとにした市の推計）、2025年は国勢調査。2021〜2024年の"
                "推計は2025年の国勢調査で直す前の値なので、2025年に段差がある。"
            )
            household_note = (
                "1955〜2024年は豊中市統計書の値（1961〜1964年は値がない）、2025年は国勢調査。2021〜2024年の推計は"
                "2025年の国勢調査で直す前の値なので、2025年に段差がある。"
            )
        elif place == SETTSU:
            population = {**population, 1950: settsu_population[1950], 1955: settsu_population[1955]}
            households = {**settsu_households, **census_households[place]}
            population_refs = [settsu_ref, *population_refs]
            household_refs = [settsu_ref, *household_refs]
            before = "1950・1955年は、合併前の3つの村（味舌・味生・鳥飼）の合計。1960・1965年は、摂津市になる前の三島町の値。"
            population_note = every_five + before + "1970年は1975年10月1日の区域に組み替えた値。"
            household_note = every_five + before
        else:
            earlier, earlier_ref = _dashboard_households(place, households)
            households = {**earlier, **households}
            household_refs = [earlier_ref, *household_refs]
        for key, title, unit, values, note, sources in (
            ("population", f"{name}の人口", "人", population, population_note, population_refs),
            ("households", f"{name}の世帯数", "世帯", households, household_note, household_refs),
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

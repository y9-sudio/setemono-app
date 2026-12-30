"""市や県が公開している、国勢調査の間の年の人口・世帯数（各年10月1日現在）（P18）。

P16 の市区町の人口・世帯数は国勢調査の年（5年ごと）だけだった。市や県が、自由に使える条件（CC BY など）で
公開している推計人口から、間の年の値を足す（fetch_jp_census_cities.py が使う）。

足すのは、次の3つを満たす5年の区間だけ（add_between）。1つでも満たさなければ、その区間は値のないまま残す。

- 国勢調査の年の値が、これまでの指標と1%以内で同じ（区域や数え方が違う区間は使わない。たとえば名古屋市の
  1950年・1960年は、あとの区域に組み替えた値なので、その前後の区間は使わない）。
- 各年10月1日現在の値（12月末や住民基本台帳の人数は混ぜない）。
- 区間の最後の年から次の国勢調査の年への変化が10%以内（登録からの推計が、国勢調査と大きくずれた区間は使わない）。

国勢調査の年の値は、これまでの値を変えない。
"""

from __future__ import annotations

import csv
import io
import re
from collections.abc import Callable
from typing import Any

import openpyxl
import xlrd

from .census_age_books import NAGOYA, WAKAYAMA, YOKOHAMA, same_area, wakayama_rows
from .common import FORMER_CODES, Downloaded, download, era_to_year, source_ref
from .tables import _text

KANAGAWA = "jp-kanagawa-population-statistics"
KYOTO_PREF = "jp-kyoto-pref-statistical-yearbook"
NAGAOKAKYO = "jp-nagaokakyo-statistics"
OKINAWA = "jp-okinawa-population-estimates"
OKINAWA_CITY = "jp-okinawa-city-statistics"
KUMAMOTO = "jp-kumamoto-city-statistics"
SHIZUOKA = "jp-shizuoka-city-statistics"
CENSUS = "jp-stat-census"

Values = dict[int, float]
Refs = list[dict[str, str]]
Found = tuple[Values, Values, Refs]  # (人口, 世帯数, 出典)

STEP_LIMIT = 0.1
LAST_CENSUS = 2025

YOKOHAMA_URL = "https://www.city.yokohama.lg.jp/city-info/yokohamashi/tokei-chosa/portal/jinko/choki.files/1.xlsx"
NAGOYA_URL = "https://www.city.nagoya.jp/_res/projects/default_project/_page_/001/003/711/2026-city-suii.xlsx"
KANAGAWA_URL = "https://catalog.opendata.pref.kanagawa.jp/dataset/{}/resource/{}/download/{}"
# 年 → (データセット, リソース, ファイル名)
KANAGAWA_FILES = {
    2001: ("a1847dad-a564-466a-9b31-8a02c05e84c4", "6cfe1f73-7039-4053-9573-7331bdc06b58", "jinkotosetai_h13.xlsx"),
    2002: ("f33e8897-d0f1-4930-ba68-93d7641b6908", "3207bb31-12e9-40d1-ae92-039cb2c5fd77", "jinkotosetai_h14.xlsx"),
    2003: ("5f052a38-b602-44c0-891e-9b10442147b5", "29bab3a6-c963-432c-b8b5-e0dc40410278", "jinkotosetai_h15.xlsx"),
    2004: ("6699c4c8-e548-41fa-abae-24517961b5de", "64927821-0cad-493e-b14d-c81c8a7719a1", "jinkotosetai_h16.xlsx"),
    2005: ("ef03dd79-267b-4418-9bdf-5375de476042", "3fc08373-263f-46f5-94f6-494c71f423f8", "jinkotosetai_h17.xlsx"),
    2006: ("61038a3d-3a9a-46ab-af38-de58e54019c4", "a29d4820-a767-475b-ba8e-4207e71194c9", "jinkotosetai_h18.xlsx"),
    2007: ("260d4bae-3ecf-4759-8693-727559f409bd", "7da3493f-cca0-452b-9bec-c02b9daac5f3", "jinkotosetai_h19.xlsx"),
    2008: ("8c1adbfe-67d5-41c0-a7b5-b589504c321a", "8b530a75-5932-49c4-b016-c171fdf13631", "jinkotosetai_20.xlsx"),
    2009: ("504bf9c8-dbd7-4bb8-9034-7ec5ffc7f805", "84156210-d8b3-445b-9080-6cd2a0510946", "jinkotosetai_h21.xlsx"),
    2010: ("95c60204-ce79-4aaa-84cd-42d54f9633cd", "fef1f231-66e6-475e-b14e-1c8735179578", "jinkotosetai_h22.xlsx"),
    2011: ("15bf5fd5-28bc-4b6d-bd0b-25280eba22be", "eca491dc-115b-43c7-af38-68a18811baaf", "jinkotosetai_h23.xlsx"),
    2012: ("f9ebd2a4-1acb-4b85-897c-bb78d4b28ced", "1934de92-c002-4cc8-8c45-780f6a2b0c54", "jinkotosetai_h24.xlsx"),
    2013: ("2323fb06-441d-4c25-b970-985b7ffaf4be", "0198a3f0-cab2-4e7b-bba6-a41a07d8991b", "jinkotosetai_25.xlsx"),
    2014: ("fc83e9bb-e554-45a4-afd4-36a8ea2136ae", "f8a376ab-9435-40af-ac85-c6a2595dac75", "jinkotosetai_h26.xlsx"),
    2015: ("89dd16c8-9a6c-4483-9eae-1623325a43e2", "a27e150f-2110-4b14-9641-510c499eec7b", "jinkotosetai_h27.xlsx"),
    2016: ("f82f0194-5a4c-4b01-b9e5-13494da62f3c", "960f33c2-d561-4260-935a-3f63f90e261e", "jinkotosetai_h28.xlsx"),
    2017: ("1e60d496-e72e-4313-97fc-b0f0370ef5a6", "dacacdc2-adcd-475d-af80-dcae0291c721", "jinkotosetai_h29.xlsx"),
    2018: ("6b1bf1de-ebc5-43d8-9675-a7a9733e83ef", "83daffef-e533-4894-813a-c2359b00fe67", "jinkotosetai_h30.xlsx"),
    2019: ("f2b5098f-883b-4e01-973b-9f2abebbdcbd", "a71bbb47-4bbe-4c9c-9e88-9a517007a914", "jinkotosetai_h31r1.xlsx"),
    2020: ("20501067-c70a-4f97-ab81-30c77cb5f78a", "766a7ceb-d159-4856-8346-297e77bb81a2", "jinkotosetai_r2.xlsx"),
    2021: ("fe50e92a-4ebb-40ed-a761-637c8880aee7", "24dcd988-1015-4ea2-8009-3aac0f2fcf2e", "jinkotosetai_r3.xlsx"),
    2022: ("dfaba189-b106-47e1-a3c9-85651307114c", "05679ba9-cc2e-485b-8d10-e01efb89d1ff", "jinkotosetai_r4_10.xlsx"),
    2023: ("8c8dee70-c8fe-440d-84d4-30415c4debed", "1e6f51e8-3e54-4d71-bf86-614f1315e936", "jinkotosetai_r5_10.xlsx"),
    2024: ("71213544-0e9d-4d31-bb27-ad7f5c65c682", "2e0e2e54-0b8a-4812-9000-d7bb8549d332", "jinkotosetai_r6_10.xlsx"),
}
KYOTO_CSV = (
    "https://data.bodik.jp/ja/dataset/16e763b7-3517-4e20-90fe-d9b783e5d46d/resource/"
    "7f49fe19-44c0-4078-abc0-5f6dceb53510/download/tokeisyo0205.csv"
)
KYOTO_2024 = "https://www.pref.kyoto.jp/tokei/yearly/tokeisyo/ts2024/documents/tokeisyo2024a0205.xlsx"
NAGAOKAKYO_URL = "http://www.city.nagaokakyo.lg.jp/cmsfiles/contents/0000015/15707/2-1.csv"
OKINAWA_URL = (
    "https://data.bodik.jp/dataset/e7b059e7-755e-446a-addb-d47ae7bbbaa0/resource/"
    "386b75c2-3256-49a7-a040-af2108b98bcd/download/470007_estimatespopulation_longtermseries.csv"
)
OKINAWA_CITY_URL = (
    "https://data.bodik.jp/dataset/d6cecc4c-eba2-47b8-874e-7137e70bf7a7/resource/"
    "9c39b457-94cb-4b54-b8e6-f1649f48611e/download/upload"
)
KUMAMOTO_URL = "https://data.bodik.jp/ja/dataset/608a3c07-da7c-407d-b40e-73e51bbfb937/resource/{}"
KUMAMOTO_POPULATION = "e9d04916-2dbc-4b05-957d-5e544fa154c1/download/t02011_.csv"
KUMAMOTO_HOUSEHOLDS = "3f0e82ee-bdbf-4c02-9f07-e43a28a3d3bf/download/t02012_.csv"
SHIZUOKA_URL = "https://www.city.shizuoka.lg.jp/documents/55837/r6_2_5.xls"

KYOTO_CITIES = {
    "JP-26204": "宇治市",
    "JP-26206": "亀岡市",
    "JP-26207": "城陽市",
    "JP-26208": "向日市",
    "JP-26209": "長岡京市",
    "JP-26210": "八幡市",
    "JP-26211": "京田辺市",
}


def _number(cell: object) -> float | None:
    text = _text(cell).replace(",", "")
    return float(text) if re.fullmatch(r"\d+(\.\d+)?", text) else None


def _sheets(body: bytes) -> dict[str, list[list[Any]]]:
    if body.startswith(b"PK"):
        book = openpyxl.load_workbook(io.BytesIO(body), read_only=True, data_only=True)
        return {sheet.title: [list(row) for row in sheet.iter_rows(values_only=True)] for sheet in book.worksheets}
    old = xlrd.open_workbook(file_contents=body)
    return {sheet.name: [sheet.row_values(r) for r in range(sheet.nrows)] for sheet in old.sheets()}


def _decode(body: bytes) -> str:
    try:
        return body.decode("utf-8-sig")
    except UnicodeDecodeError:
        return body.decode("cp932")


def _csv(got: Downloaded) -> list[list[str]]:
    return list(csv.reader(io.StringIO(_decode(got.body))))


def add_between(base: Values, found: Values, years: range = range(1950, LAST_CENSUS, 5)) -> Values:
    """found のうち、このファイルの最初に書いた条件を満たす区間の、国勢調査の間の年の値。"""
    out: Values = {}
    for start in years:
        end = start + 5
        inside = {year: found[year] for year in range(start + 1, end) if year in found}
        ends = [year for year in (start, end) if year in found and year in base]
        if not inside or not ends or not all(same_area(found[year], base[year]) for year in ends):
            continue
        last = max(inside)
        if end in base and abs(base[end] / inside[last] - 1) > STEP_LIMIT:
            continue
        out |= inside
    return out


def _yokohama() -> Found:
    got = download(YOKOHAMA_URL, YOKOHAMA, "1_population.xlsx")
    rows = next(iter(_sheets(got.body).values()))
    population: Values = {}
    households: Values = {}
    for row in rows:
        year, people, houses = _number(row[1]), _number(row[4]), _number(row[3])
        # 2025年は、2020年の国勢調査をもとにした推計なので使わない（国勢調査の値がある）
        if year is not None and people is not None and houses is not None and 1950 <= year < LAST_CENSUS:
            population[int(year)], households[int(year)] = people, houses
    ref = source_ref(YOKOHAMA, got, "長期時系列データ 第1表「人口、世帯数（各年10月1日現在）－市」")
    return population, households, [ref]


def _nagoya() -> Found:
    got = download(NAGOYA_URL, NAGOYA, "city_suii.xlsx")
    rows = next(iter(_sheets(got.body).values()))
    population: Values = {}
    households: Values = {}
    era = ""
    for row in rows:
        cells = [str(cell).strip() for cell in row if cell not in (None, "")]
        if cells and cells[0] in ("明治", "大正", "昭和", "平成", "令和"):
            era = cells.pop(0)
        date = re.fullmatch(r"(元|\d+)\.\s*(\d+)\.\s*(\d+)", cells[0]) if cells else None
        if not era or date is None or (date[2], date[3]) != ("10", "1"):
            continue
        year = era_to_year(era, 1 if date[1] == "元" else int(date[1]))
        if 1950 <= year <= LAST_CENSUS:
            households[year], population[year] = float(cells[2]), float(cells[3])
    ref = source_ref(NAGOYA, got, "名古屋市の人口の推移（各年10月1日現在の世帯数と人口。間の年は推計人口）")
    return population, households, [ref]


def _kanagawa(name: str) -> Callable[[], Found]:
    def read() -> Found:
        population: Values = {}
        households: Values = {}
        refs: Refs = []
        for year, parts in KANAGAWA_FILES.items():
            got = download(KANAGAWA_URL.format(*parts), KANAGAWA, f"{year}_{parts[2]}")
            sheets = _sheets(got.body)
            rows = next((sheet for title, sheet in sheets.items() if _text(title) == "10月"), None)
            if rows is None:
                if len(sheets) != 1:
                    raise ValueError(f"神奈川県の{year}年の表に10月のシートがありません: {list(sheets)}")
                rows = next(iter(sheets.values()))
            heading = "".join(_text(cell) for row in rows[:5] for cell in row)
            if "10月1日現在" not in heading:
                raise ValueError(f"神奈川県の{year}年の表が10月1日現在ではありません: {heading[:80]}")
            matches = [row for row in rows if any(_text(cell) == name for cell in row)]
            if len(matches) != 1:
                raise ValueError(f"神奈川県の{year}年の表に{name}の行が1つではありません")
            numbers = [value for cell in matches[0] if (value := _number(cell)) is not None]
            households[year], population[year] = numbers[0], numbers[1]
            if numbers[1] != numbers[2] + numbers[3]:
                raise ValueError(f"神奈川県の{year}年の表の{name}の男女の合計が総数と合いません")
            refs.append(source_ref(KANAGAWA, got, f"{year}年10月1日現在 人口と世帯（市区町村別）の{name}"))
        return population, households, refs

    return read


def _kyoto(place: str) -> Callable[[], Found]:
    def read() -> Found:
        code = place.removeprefix("JP-")
        codes = {code, *FORMER_CODES.get(place, ())}
        population: Values = {}
        got = download(KYOTO_CSV, KYOTO_PREF, "population_estimates.csv")
        for row in _csv(got):
            if len(row) > 6 and row[3] in codes and row[5] == "総数" and row[0].endswith("001010"):
                year = int(row[0][:4])
                if year in population:
                    raise ValueError(f"京都府の推計人口の{place}の{year}年の行が2つあります")
                population[year] = float(row[6])
        refs = [source_ref(KYOTO_PREF, got, f"市区町村別推計人口（時系列、各年10月1日現在）の地域コード {'・'.join(sorted(codes))}")]
        latest = download(KYOTO_2024, KYOTO_PREF, "2024_population_estimates.xlsx")
        rows = next(iter(_sheets(latest.body).values()))
        if "各年10月1日現在" not in "".join(_text(cell) for row in rows[:3] for cell in row):
            raise ValueError("京都府統計書の推計人口の表が、各年10月1日現在ではありません")
        # 見出しは「令和２年」「３」「４」…。2020年からは国勢調査の確定値にもとづく、こちらの値を使う
        header = next(row for row in rows if any(_text(cell) == "令和2年" for cell in row))
        first = [_text(cell) for cell in header].index("令和2年")
        row = next(row for row in rows if any(_text(cell) == KYOTO_CITIES[place] for cell in row))
        for column in range(first, len(header)):
            era_year = re.fullmatch(r"(?:令和)?(\d+)年?", _text(header[column]))
            value = _number(row[column])
            if era_year and value is not None and (year := 2018 + int(era_year[1])) < LAST_CENSUS:
                male, female = _number(row[column + 1]), _number(row[column + 2])
                if male is None or female is None or male + female != value:
                    raise ValueError(f"京都府統計書の{place}の{year}年の男女の合計が総数と合いません")
                population[year] = value
        refs.append(source_ref(KYOTO_PREF, latest, f"令和6年京都府統計書 2-5表「市区町村別推計人口」の{KYOTO_CITIES[place]}"))
        households: Values = {}
        if place == "JP-26209":
            _people, households, house_refs = _nagaokakyo()
            refs += house_refs
        return population, households, refs

    return read


def _nagaokakyo() -> Found:
    got = download(NAGAOKAKYO_URL, NAGAOKAKYO, "2-1.csv")
    population: Values = {}
    households: Values = {}
    rows = _csv(got)
    header = next(row for row in rows if row[0] == "#property")
    if [_text(cell) for cell in header[1:4]] != [_text(cell) for cell in ("年次", "世帯数（世帯）", "人口・総数（人）")]:
        raise ValueError(f"長岡京市統計書 2-1 の列が想定と違います: {header}")
    for row in rows:
        date = re.fullmatch(r"(昭和|平成|令和)(元|\d+)", row[1].strip())
        if date is None:
            continue
        year = era_to_year(date[1], 1 if date[2] == "元" else int(date[2]))
        houses, people, male, female = (_number(cell) for cell in row[2:6])
        if houses is None or people is None or male is None or female is None or people != male + female:
            raise ValueError(f"長岡京市統計書 2-1 の{year}年の行が想定と違います: {row}")
        if 1950 <= year < LAST_CENSUS:
            households[year], population[year] = houses, people
    return population, households, [source_ref(NAGAOKAKYO, got, "令和7年版 長岡京市統計書 2-1（世帯数・人口の推移、各年10月1日現在）")]


def _okinawa(place: str) -> Callable[[], Found]:
    def read() -> Found:
        got = download(OKINAWA_URL, OKINAWA, "long_term.csv")
        code = place.removeprefix("JP-")
        population: Values = {}
        for row in _csv(got):
            if row[2] == code and row[4] == "総数":
                if not row[0].endswith("10-01"):
                    raise ValueError(f"沖縄県の推計人口の時点が10月1日ではありません: {row[0]}")
                if (year := int(row[0][:4])) < LAST_CENSUS:
                    population[year] = float(row[5])
        refs = [source_ref(OKINAWA, got, f"沖縄県市町村別推計人口（長期時系列統計データ、各年10月1日現在）のコード {code}")]
        households: Values = {}
        if place == "JP-47211":
            people, households, city_refs = _okinawa_city()
            population = {**population, **{year: value for year, value in people.items() if year < 1970}}
            refs += city_refs
        return population, households, refs

    return read


def _okinawa_city() -> Found:
    got = download(OKINAWA_CITY_URL, OKINAWA_CITY, "2-1.csv")
    population: Values = {}
    households: Values = {}
    header, *rows = _csv(got)
    if [_text(cell) for cell in header[:2]] != ["年次", "人口_総数"] or _text(header[4]) != "世帯数":
        raise ValueError(f"沖縄市統計書の表の列が想定と違います: {header}")
    for row in rows:
        if not re.match(r"\d{4}/10/1$", row[0] if row else ""):
            continue
        year, people, houses = int(row[0][:4]), _number(row[1]), _number(row[4])
        if 1950 <= year <= 1980 and people is not None:
            population[year] = people
            if houses is not None:
                households[year] = houses
    # 合併前のコザ市と美里村の合計（琉球の国勢調査の報告書を読んだ値と同じことを確かめる）
    if (population[1960], households[1960]) != (float(46695 + 19963), float(13245 + 4523)):
        raise ValueError("沖縄市統計書の1960年の値が、琉球の国勢調査の報告書と違います")
    return population, households, [source_ref(OKINAWA_CITY, got, "沖縄市統計書 分野2 人口 1「人口および世帯数の推移」")]


def _kumamoto() -> Found:
    people = download(KUMAMOTO_URL.format(KUMAMOTO_POPULATION), KUMAMOTO, "t02011.csv")
    houses = download(KUMAMOTO_URL.format(KUMAMOTO_HOUSEHOLDS), KUMAMOTO, "t02012.csv")
    population: Values = {}
    households: Values = {}
    # 1994年までの国勢調査の間の年は12月31日現在なので使わない（データセットの説明：平成8年以降は10月1日現在の推計人口）
    for row in csv.DictReader(io.StringIO(_decode(people.body))):
        if (year := int(row["年次"])) >= 1995 and (value := _number(row["人口【人】"])) is not None:
            population[year] = population.get(year, 0) + value  # 男と女の行を足す
    for row in csv.DictReader(io.StringIO(_decode(houses.body))):
        if (year := int(row["年次"])) >= 1995 and (value := _number(row["世帯数【世帯】"])) is not None:
            households[year] = value
    refs = [
        source_ref(KUMAMOTO, people, "T02011 熊本市推計人口（当時市域）"),
        source_ref(KUMAMOTO, houses, "T02012 熊本市世帯数（当時市域）"),
    ]
    return population, households, refs


def _shizuoka() -> Found:
    got = download(SHIZUOKA_URL, SHIZUOKA, "r6_2_5.xls")
    sheets = _sheets(got.body)
    population: Values = {}
    households: Values = {}

    def read(rows: list[list[Any]], first_year: int) -> None:
        """「昭和30年」「31」… の行を順に読む。元号のない行は前の行の次の年。"""
        year = 0
        for row in rows:
            head = _text(row[0]) or _text(row[1])
            labelled = re.fullmatch(r"(昭和|平成|令和)(元|\d+)年?", head)
            if labelled:
                year = era_to_year(labelled[1], 1 if labelled[2] == "元" else int(labelled[2]))
            elif re.fullmatch(r"\d{1,2}", head) and year:
                era = "昭和" if year < 1988 else "平成" if year < 2018 else "令和"
                if era_to_year(era, int(head)) != year + 1:
                    raise ValueError(f"静岡市の表の年の並びが想定と違います: {head}（前の行は{year}年）")
                year += 1
            else:
                continue
            numbers = [value for cell in row[1:] if (value := _number(cell)) is not None and value > 1000]
            if year >= first_year and len(numbers) >= 4:
                if numbers[0] != numbers[1] + numbers[2] or year in population:
                    raise ValueError(f"静岡市の表の{year}年の行が想定と違います")
                population[year], households[year] = numbers[0], numbers[3]

    # 1960年までの間の年は、住民登録の人数（12月末）なので使わない（表の注）
    read(sheets["表５(2)"], 1960)
    read(sheets["表５(1)"], 2004)
    ref = source_ref(SHIZUOKA, got, "静岡市統計書 2-5「人口の推移」(1)静岡市（2004年〜）・(2)旧静岡市（1960〜2002年）")
    return population, households, [ref]


def _wakayama() -> Found:
    rows, got = wakayama_rows()
    return (
        {year: float(row["人口_総数(人)"]) for year, row in rows.items()},
        {year: float(row["世帯数(世帯)"]) for year, row in rows.items()},
        [source_ref(WAKAYAMA, got, "国勢調査-男女別、人口・世帯数の推移")],
    )


READERS: dict[str, Callable[[], Found]] = {
    "JP-14100": _yokohama,
    "JP-23100": _nagoya,
    "JP-14130": _kanagawa("川崎市"),
    "JP-14150": _kanagawa("相模原市"),
    **{place: _kyoto(place) for place in KYOTO_CITIES},
    "JP-47201": _okinawa("JP-47201"),
    "JP-47211": _okinawa("JP-47211"),
    "JP-43100": _kumamoto,
    "JP-22100": _shizuoka,
    "JP-30201": _wakayama,
}


def extend(place: str, population: Values, households: Values) -> tuple[Values, Values, Refs, Refs]:
    """国勢調査の値（population・households）に、間の年と1980年より前の値を足す。

    戻り値は (足す人口, 足す世帯数, 人口に使った出典, 世帯数に使った出典)。もとの値は変えない。
    """
    if place not in READERS:
        return {}, {}, [], []
    found_people, found_houses, refs = READERS[place]()
    new_people = add_between(population, found_people)
    # 国勢調査の年の値がまだない年（沖縄市の1965年まで）
    new_people |= {
        year: value for year, value in found_people.items() if year % 5 == 0 and year < 1970 and year not in population
    }
    # 1980年より前の国勢調査の世帯数は、同じ表の人口がこれまでの指標と同じ区域の年だけ
    everyone = {**population, **new_people}
    census_people = _nagaokakyo()[0] if place == "JP-26209" else _okinawa_city()[0] if place == "JP-47211" else found_people
    early = {
        year: value
        for year, value in found_houses.items()
        if year % 5 == 0
        and year < 1980
        and year not in households
        and year in census_people
        and same_area(census_people[year], everyone[year])
    }
    # 世帯数の間の年は、両端の年の人口が、これまでの指標と同じ区域の区間だけ
    same = {
        year: value
        for year, value in found_houses.items()
        if all(
            same_area(census_people[end], everyone[end])
            for end in (year // 5 * 5, year // 5 * 5 + 5)
            if end in census_people and end in everyone
        )
    }
    new_houses = early | add_between({**households, **early}, same)
    people_refs = [ref for ref in refs if new_people and ref["sourceId"] != NAGAOKAKYO]
    house_refs = [ref for ref in refs if new_houses and ref["sourceId"] not in (KYOTO_PREF, OKINAWA)]
    return new_people, new_houses, people_refs, house_refs

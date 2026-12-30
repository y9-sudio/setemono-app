"""国勢調査だけから、舞台の市区町の人口・世帯数を作る（P16）。

関西の11市・熊本県の4市町・関東の11市区・福岡県と北海道と沖縄県の8市・ほかの大都市圏の7市に使う。国勢調査の年の値は、
どの市区町も同じ全国の表から作る。

- 人口：
  - 1950〜1975年：国勢調査の報告書（e-Stat の PDF）。スキャンした画像で文字を取り出せないので、表を目で読んだ値を
    このファイルに書き、「増加数」の列との引き算が合うことを確かめている。
  - 1980〜2020年：国勢調査 時系列データ 第6表（fetch_jp_census_municipal.py と同じファイル）。
  - 2025年：国勢調査「都道府県・市区町村別の主な結果」。
- 世帯数：統計ダッシュボードの国勢調査の値（1980〜2025年）。2010年からは「主な結果」と同じことを確かめる。
- P18 で足した値：市や県が公開している推計人口による、国勢調査の間の年の人口・世帯数（open_city_series.py）と、
  国勢調査の報告書などによる1980年より前の世帯数（census_age_books.py）。見つかった市だけで、ほかの市は5年ごとのまま。

合併で新しくできた市（さいたま市・合志市・北九州市）の、できる前の値は、もとの市や町の合計（common.FORMER_CODES）。
沖縄県の1965年より前は、この報告書に載っていない（アメリカの統治のもとにあったため）。値のない年は埋めない（ルール1）。
"""

from __future__ import annotations

import io

import openpyxl

from . import fetch_jp_stat_dashboard as dashboard
from .census_age_books import DORMITORY_NOTE, early_households
from .common import (
    FORMER_CODES,
    HOME_PLACES,
    PREFECTURES,
    Downloaded,
    Series,
    download,
    make_points,
    prefecture_code,
    source_ref,
)
from .fetch_jp_census_municipal import FILES, fetch_file
from .fetch_jp_osaka_cities import MAIN_TABLES
from .open_city_series import extend
from .tables import ESTAT, _sheet_rows, _text

CENSUS = "jp-stat-census"
FIRST_YEAR = 1950

Row = tuple[int, int, int]  # (その年の人口, 前の年の人口（組替）, 増加数)
YEARS = ((1955, 1950), (1965, 1960), (1975, 1970))
# 市区町 → (1955年の表, 1965年の表, 1975年の表)。1つの表に2つ以上の行があるのは、合併する前の市や町（合計して使う）
BOOK_ROWS: dict[str, tuple[tuple[Row, ...], tuple[Row, ...], tuple[Row, ...]]] = {
    # 関西
    "JP-26204": (((40061, 38231, 1830),), ((68934, 47336, 21598),), ((133405, 103497, 29908),)),
    "JP-26206": (((38049, 37885, 164),), ((43335, 42355, 980),), ((58184, 47151, 11033),)),
    "JP-26207": (((13977, 13706, 271),), ((20038, 14690, 5348),), ((58923, 35658, 23265),)),
    "JP-26208": (((10506, 9423, 1083),), ((20730, 12734, 7996),), ((45886, 36988, 8898),)),
    "JP-26209": (((11627, 10614, 1013),), ((27522, 15050, 12472),), ((65557, 51414, 14143),)),
    "JP-26210": (((16147, 16063, 84),), ((19204, 16322, 2882),), ((50132, 22974, 27158),)),
    "JP-26211": (((15387, 15391, -4),), ((17333, 15793, 1540),), ((30022, 21507, 8515),)),
    "JP-25201": (((107498, 102860, 4638),), ((121041, 113547, 7494),), ((191481, 171777, 19704),)),
    "JP-27140": (((251793, 213688, 38105),), ((466412, 371502, 94910),), ((750688, 594367, 156321),)),
    "JP-29201": (((115674, 111992, 3682),), ((160641, 134577, 26064),), ((257538, 208266, 49272),)),
    "JP-30201": (((220021, 197873, 22148),), ((328657, 285155, 43502),), ((389717, 365267, 24450),)),
    # 熊本県（合志市は合志・西合志）
    "JP-43100": (((332493, 290990, 41503),), ((407052, 373922, 33130),), ((488166, 449254, 38912),)),
    "JP-43216": (
        ((9778, 8998, 780), (10044, 10073, -29)),
        ((8740, 9310, -570), (9938, 9890, 48)),
        ((8879, 8706, 173), (13785, 10945, 2840)),
    ),
    "JP-43403": (((9305, 9070, 235),), ((20054, 21885, -1831),), ((18086, 18322, -236),)),
    "JP-43404": (((12115, 12100, 15),), ((10570, 11304, -734),), ((13138, 10881, 2257),)),
    # 関東（さいたま市は浦和・大宮・与野）
    "JP-08201": (((110436, 98546, 11890),), ((154983, 139389, 15594),), ((197953, 173789, 24164),)),
    "JP-09201": (((227153, 211266, 15887),), ((265696, 239007, 26689),), ((344420, 301231, 43189),)),
    "JP-10201": (((171265, 163996, 7269),), ((198745, 181937, 16808),), ((250241, 233632, 16609),)),
    "JP-11100": (
        ((143044, 124419, 18625), (144540, 125002, 19538), (35162, 29072, 6090)),
        ((221337, 174437, 46900), (215646, 169996, 45650), (51746, 40840, 10906)),
        ((331145, 269397, 61748), (327698, 268777, 58921), (71044, 62802, 8242)),
    ),
    "JP-12100": (((197962, 167870, 30092),), ((332188, 251241, 80947),), ((659356, 482293, 177063),)),
    "JP-13104": (((348675, 246373, 102302),), ((413910, 413690, 220),), ((367218, 390657, -23439),)),
    "JP-13108": (((277971, 182489, 95482),), ((359672, 351053, 8619),), ((355382, 355873, -491),)),
    "JP-13112": (((523630, 408226, 115404),), ((742880, 653210, 89670),), ((805787, 787338, 18449),)),
    "JP-14100": (((1143687, 951189, 192498),), ((1788915, 1375710, 413205),), ((2621771, 2238253, 383518),)),
    "JP-14130": (((445520, 319226, 126294),), ((854866, 632975, 221891),), ((1014951, 973497, 41454),)),
    "JP-14150": (((83841, 68898, 14943),), ((163381, 101655, 61726),), ((377398, 278326, 99072),)),
    # 福岡県（1955年の北九州市は若松・八幡・戸畑・小倉・門司）
    "JP-40130": (((544312, 442215, 102097),), ((749808, 661395, 88413),), ((1002201, 871717, 130484),)),
    "JP-40100": (
        ((97310, 89574, 7736), (286241, 235431, 50810), (97214, 87885, 9329), (242240, 199283, 42957), (145027, 124399, 20628)),
        ((1042388, 986401, 55987),),
        ((1058058, 1042318, 15740),),
    ),
    "JP-40203": (((138804, 121487, 17317),), ((158974, 155041, 3933),), ((204474, 194178, 10296),)),
    # 北海道
    "JP-01100": (((426620, 346761, 79859),), ((794908, 601151, 193757),), ((1240613, 1010177, 230436),)),
    "JP-01202": (((242582, 228994, 13588),), ((243418, 243021, 397),), ((307453, 292286, 15167),)),
    "JP-01204": (((164971, 136697, 28274),), ((245246, 215270, 29976),), ((320526, 297189, 23337),)),
    # 沖縄県（1965年より前は載っていない。沖縄市の1970年は、合併前のコザ市と美里村を組み替えた値）
    "JP-47201": ((), (), ((295006, 276394, 18612),)),
    "JP-47211": ((), (), ((91347, 82781, 8566),)),
    # ほかの大都市圏
    "JP-04100": (((375844, 341685, 34159),), ((480925, 425272, 55653),), ((615473, 545065, 70408),)),
    "JP-23100": (((1336780, 1083412, 253368),), ((1935430, 1697093, 238337),), ((2079740, 2036053, 43687),)),
    "JP-34100": (((357287, 287441, 69846),), ((504245, 431336, 72909),), ((852611, 746287, 106324),)),
    "JP-15100": (((261758, 243266, 18492),), ((356302, 325018, 31284),), ((423188, 383919, 39269),)),
    "JP-22100": (((295172, 256267, 38905),), ((367705, 328819, 38886),), ((446952, 416378, 30574),)),
    "JP-22130": (((268792, 227140, 41652),), ((392632, 357098, 35534),), ((468884, 432221, 36663),)),
    "JP-33100": (((235754, 205025, 30729),), ((291825, 260773, 31052),), ((513471, 460542, 52929),)),
}
PLACES = {place: HOME_PLACES[place] for place in BOOK_ROWS}
TITLES = {
    1955: "昭和30年国勢調査 第12表「都道府県市区郡町村別人口，人口増加数（昭和25年～30年）」",
    1965: "昭和40年国勢調査 第17表「市区町村・人口集中地区別人口，人口増加数（昭和35年～40年）」",
    1975: "昭和50年国勢調査 第16表「市区町村・人口集中地区別人口，人口増加数（昭和45年～50年）」",
}
# 年 → 都道府県コードの順に3つに分かれた PDF の番号：（〜15新潟県, 〜29奈良県, 30和歌山県〜）
BOOK_FILES = {
    1955: ("000007914623", "000007914624", "000007914625"),
    1965: ("000007917096", "000007917097", "000007917098"),
    1975: ("000007915400", "000007915401", "000007915402"),
}

Values = dict[int, float]
Refs = list[dict[str, str]]


def _books(place: str) -> tuple[Values, Refs]:
    pref = prefecture_code(place)
    part = 0 if pref <= "15" else 1 if pref <= "29" else 2
    population: Values = {}
    refs: Refs = []
    for (year, before), rows in zip(YEARS, BOOK_ROWS[place], strict=True):
        if not rows:
            continue
        stat_id = BOOK_FILES[year][part]
        got = download(ESTAT.format(stat_id, 2), CENSUS, f"{year}_population_{stat_id}.pdf")
        if not got.body.startswith(b"%PDF"):
            raise ValueError(f"{TITLES[year]} が PDF ではありません")
        for value, value_before, increase in rows:
            if value - value_before != increase:
                raise ValueError(f"{TITLES[year]} の {place} の増加数が合いません（読み間違い）")
        population[year] = float(sum(row[0] for row in rows))
        population[before] = float(sum(row[1] for row in rows))
        refs.append(source_ref(CENSUS, got, f"{TITLES[year]}{PREFECTURES[pref]}、{stat_id}"))
    return population, refs


def _trend(pref: str) -> tuple[dict[str, Values], Downloaded]:
    """1980〜2020年の国勢調査の人口（時系列データ 第6表。原数値）。コードが変わった市は前のコードの行を使う。"""
    got = fetch_file(pref)
    here = [place for place in PLACES if prefecture_code(place) == pref]
    wanted = {code for place in here for code in (place.removeprefix("JP-"), *FORMER_CODES.get(place, ()))}
    by_code: dict[str, Values] = {}
    for sheet in openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True).worksheets:
        if "不詳補完値" in sheet.title:
            continue
        for row in sheet.iter_rows(values_only=True):
            code = _text(row[2])
            if code in wanted:
                year = int(str(row[0]).removesuffix("年"))
                if year in by_code.setdefault(code, {}):
                    raise ValueError(f"{code} の {year}年の行が2つあります")
                by_code[code][year] = float(row[4])
    out: dict[str, Values] = {}
    for place in here:
        former = [by_code[code] for code in FORMER_CODES.get(place, ())]
        joined = {year: sum(values[year] for values in former) for year in (former[0] if former else ())}
        out[place] = {**joined, **by_code[place.removeprefix("JP-")]}
        if sorted(out[place]) != list(range(1980, 2021, 5)):
            raise ValueError(f"時系列データ 第6表の {place} の年がそろっていません: {sorted(out[place])}")
    return out, got


def _main_tables() -> tuple[dict[str, Values], dict[str, Values], Refs]:
    """「都道府県・市区町村別の主な結果」の人口と世帯総数（2010〜2025年）。"""
    population: dict[str, Values] = {place: {} for place in PLACES}
    households: dict[str, Values] = {place: {} for place in PLACES}
    refs: Refs = []
    for year, (stat_id, people, houses, _before, area) in MAIN_TABLES.items():
        got = download(ESTAT.format(stat_id, 0), CENSUS, f"{year}_main_{stat_id}")
        for row in _sheet_rows(got.body):
            place = f"JP-{_text(row[area])[:5]}"
            if place == "JP-43201":  # 熊本市は2012年にコードが変わった
                place = "JP-43100"
            if place not in PLACES:
                continue
            if PLACES[place] not in "".join(_text(cell) for cell in row[:8]):
                raise ValueError(f"{year}年の主な結果の {place} の名前が違います")
            if year in population[place]:
                raise ValueError(f"{year}年の主な結果に {place} の行が2つあります")
            population[place][year], households[place][year] = float(row[people]), float(row[houses])
        refs.append(source_ref(CENSUS, got, f"{year}年国勢調査 都道府県・市区町村別の主な結果、{stat_id}"))
    for place, values in population.items():
        if sorted(values) != sorted(MAIN_TABLES):
            raise ValueError(f"主な結果に {place} の行のない年があります: {sorted(values)}")
    return population, households, refs


FORMER_NOTES = {
    "JP-11100": "2000年より前は、合併前の浦和市・大宮市・与野市（1955年は与野町）の合計。",
    "JP-43216": "2005年より前は、合併前の合志町・西合志町（1965年より前は村）の合計。",
    "JP-40100": "1955年より前は、合併前の門司・小倉・若松・八幡・戸畑の5つの市の合計。",
    "JP-47201": "1960年は琉球政府の国勢調査（12月1日現在）の値。1950・1955・1965年の値はまだない"
    "（アメリカの統治のもとにあったため、日本の国勢調査の報告書に載っていない）。",
    "JP-47211": "1965年までは沖縄市統計書の値（合併前のコザ市と美里村の合計。1950〜1960年の琉球の国勢調査は12月1日現在）。",
}


# 那覇市の、琉球政府の1960年国勢調査の人口と世帯数。報告書のスキャンした画像を目で読んだ値。同じ表のコザ市と美里村の合計が
# 沖縄市統計書の値と同じことを open_city_series.py で確かめている
NAHA_1960 = (223047, 57897)
RYUKYU_1960 = ("000008196643", "1960年国勢調査報告（琉球政府）の市町村別の人口と世帯数")


def _year_list(values: Values) -> str:
    """「1951〜1959・1966〜1974年」のような、年の一覧。間に国勢調査の年だけがあるときは続きとして書く。"""
    groups: list[list[int]] = []
    for year in sorted(values):
        if groups and (year - groups[-1][1] == 1 or (year - groups[-1][1] == 2 and (year - 1) % 5 == 0)):
            groups[-1][1] = year
        else:
            groups.append([year, year])
    return "・".join(f"{a}〜{b}" if a != b else str(a) for a, b in groups) + "年"


def build() -> list[Series]:
    trends = {pref: _trend(pref) for pref in sorted({prefecture_code(place) for place in PLACES})}
    main_population, main_households, main_refs = _main_tables()
    out: list[Series] = []
    for place, name in PLACES.items():
        pref = prefecture_code(place)
        books, book_refs = _books(place)
        trend, trend_got = trends[pref][0][place], trends[pref][1]
        observations, dashboards = dashboard.read_joined(place)
        houses = observations[dashboard.HOUSEHOLDS]
        if sorted(houses) != list(range(1980, 2026, 5)):
            raise ValueError(f"{place} の世帯数の年がそろっていません: {sorted(houses)}")
        for year in MAIN_TABLES:
            if year <= 2020 and trend[year] != main_population[place][year]:
                raise ValueError(f"{place} の{year}年の人口が、2つの表で違います")
            if houses[year] != main_households[place][year]:
                raise ValueError(f"{place} の{year}年の世帯数が、2つの資料で違います")
        census = {**books, **trend, 2025: main_population[place][2025]}
        extra_people, extra_houses, people_refs, house_refs = extend(place, census, houses)
        book_houses, book_house_refs = early_households(place)
        for year, value in book_houses.items():
            if extra_houses.get(year, value) != value:
                raise ValueError(f"{place} の{year}年の世帯数が、市の表と報告書で違います")
        if place == "JP-47201":
            stat_id, ryukyu_title = RYUKYU_1960
            got = download(ESTAT.format(stat_id, 2), CENSUS, f"1960_ryukyu_{stat_id}.pdf")
            ref = source_ref(CENSUS, got, f"{ryukyu_title}、{stat_id}")
            extra_people, extra_houses = {1960: float(NAHA_1960[0]), **extra_people}, {1960: float(NAHA_1960[1]), **extra_houses}
            people_refs, house_refs = [ref, *people_refs], [ref, *house_refs]
        early_houses = {year: value for year, value in {**extra_houses, **book_houses}.items() if year < 1980}
        population = {**extra_people, **census}
        all_houses = {**early_houses, **extra_houses, **houses}
        between = {year: value for year, value in extra_people.items() if year % 5}
        houses_between = {year: value for year, value in extra_houses.items() if year % 5}
        former = FORMER_NOTES.get(place, "")
        for key, title, unit, values, refs, note in (
            (
                "population",
                "人口",
                "人",
                population,
                [
                    *book_refs,
                    source_ref(
                        CENSUS, trend_got, f"国勢調査 時系列データ 第6表（{PREFECTURES[pref]}、{FILES[pref][1]}）の総人口"
                    ),
                    main_refs[-1],
                    *people_refs,
                ],
                "1950年は1955年10月1日の区域に、1960年は1965年10月1日の区域に、1970年は1975年10月1日の区域に組み替えた値。"
                "ほかはその年の市区町の区域の値なので、周りの市町村を編入したあとの年は、その分も増える。",
            ),
            (
                "households",
                "世帯数",
                "世帯",
                all_houses,
                [
                    *(dashboard.ref(got, dashboard.HOUSEHOLDS, code, "世帯数") for code, got in dashboards),
                    *main_refs,
                    *house_refs,
                    *book_house_refs,
                ],
                "統計ダッシュボードの値（2010年からは国勢調査の「主な結果」と同じ）。その年の市区町の区域の値なので、"
                "周りの市町村を編入したあとの年は、その分も増える。"
                + (
                    f"1980年より前の値があるのは{'・'.join(str(y) for y in sorted(early_houses) if y % 5 == 0)}年など。" + DORMITORY_NOTE
                    if early_houses
                    else "1975年より前の値はまだない。"
                ),
            ),
        ):
            filled = between if key == "population" else houses_between
            lead = (
                f"国勢調査の年（5年ごと）の値と、市や県が公開している間の年（{_year_list(filled)}）の値"
                "（各年10月1日現在の推計。次の国勢調査の値と少しずれることがある）。"
                if filled
                else "国勢調査の年（5年ごと）だけの値で、間の年は値がない。"
            )
            points, missing = make_points(values, year_from=FIRST_YEAR)
            extra = former if key == "population" or place in ("JP-11100", "JP-43216") else ""
            out.append(
                Series(
                    id=f"{place.lower()}.{key}",
                    place=place,
                    title=f"{name}の{title}",
                    unit=unit,
                    period="calendar_year",
                    aggregation="point_in_time",
                    reference_date="10-01",
                    price_basis={"kind": "not_applicable"},
                    points=points,
                    sources=refs,
                    note=lead + note + extra,
                    missing_years=missing,
                )
            )
    return out

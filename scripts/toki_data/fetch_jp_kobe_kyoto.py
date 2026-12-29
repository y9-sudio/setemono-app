"""神戸市と京都市の人口・世帯数を作る（P15）。

どちらの市も、長い期間の表を自由に使える条件（神戸市は CC BY と互換の利用規約、京都市は CC BY 4.0）で公開している。

- 神戸市：1950〜2009年は神戸市統計書 表2-10、2010〜2025年は兵庫県推計人口の時系列（ほかの兵庫県の市町と同じ）。
  統計書の2020年より後の値は、次の国勢調査の結果で直す前の値なので使わない。
- 京都市：1950〜2025年は京都市「推計人口 長期時系列データ」の各年10月の値。
- 1920〜1947年の国勢調査（10月1日）の人口は、市の区域が今とかなり違うので、別の指標（population_before_1950）にする。

値はその年の市の区域のもの。1950年からあとに合併した町や村の人口は、合併の年から入る（注記に書く）。
国勢調査の年の値が、国や県の資料と同じことを確かめる。値のない年は埋めない（ルール1）。
"""

from __future__ import annotations

import io

import openpyxl

from . import documents, fetch_jp_hanshin_cities
from . import fetch_jp_stat_dashboard as dashboard
from .common import HOME_PLACES, Downloaded, Series, download, make_points, source_ref

KOBE, KYOTO = "JP-28100", "JP-26100"
KOBE_BOOK = "jp-kobe-statistical-book"
KYOTO_TREND = "jp-kyoto-population-estimates"
KOBE_URL = "https://www.city.kobe.lg.jp/documents/7273/2_tochi_jinkou_2025.xlsx"
KYOTO_URL = "https://www2.city.kyoto.lg.jp/sogo/toukei/Rikatsuyou/Opendata/data/OD_longterm.xlsx"

FIRST_YEAR = 1950
KOBE_BOOK_TO = 2009
BEFORE_1950 = (1920, 1925, 1930, 1935, 1940, 1947)
CENSUS_YEARS = tuple(range(1950, 2026, 5))
ByYear = dict[int, float]


def _text(cell: object) -> str:
    return "" if cell is None else documents.normalize(str(cell))


def _kobe() -> tuple[ByYear, ByYear, Downloaded]:
    """神戸市統計書 表2-10 の、全市の各年10月1日の人口・世帯数（1920年から）。"""
    got = download(KOBE_URL, KOBE_BOOK, "2_tochi_jinkou_2025.xlsx")
    book = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)
    rows = [list(row[:15]) for row in book["2-10"].iter_rows(values_only=True, max_row=300)]
    if "人口の推移" not in _text(rows[4][3]):
        raise ValueError("神戸市統計書の表2-10の題が想定と違います")
    header = next(row for row in rows if _text(row[2]) == "時間軸コード")
    wanted = {4: "区分", 5: "面積", 6: "世帯数", 7: "人口", 14: "摘要"}
    if any(_text(header[column]) != label for column, label in wanted.items()):
        raise ValueError(f"神戸市統計書の表2-10の列が想定と違います: {header}")
    population: ByYear = {}
    households: ByYear = {}
    for row in rows:
        code = _text(row[2])
        # 時間軸コードの下6桁が 000000 の行が年の値（表の後ろのほうには月ごとの値もある）
        if not (code.isdigit() and len(code) == 10 and code.endswith("000000")) or row[4] != "全市":
            continue
        year = int(code[:4])
        if "10月1日" not in _text(row[14]):
            continue  # 公簿人口（12月31日）や、戦後すぐの人口調査
        if year in population:
            # 国勢調査の年の行は、国勢調査だけをまとめたところにもう一度出てくる。同じ値なら使わない
            if (population[year], households[year]) != (float(row[7]), float(row[6])):
                raise ValueError(f"神戸市統計書の{year}年に、値の違う行が2つあります")
            continue
        if row[8] + row[9] != row[7]:
            raise ValueError(f"神戸市統計書の{year}年の男女の合計が合いません")
        if (year in CENSUS_YEARS or year in BEFORE_1950) and "国勢調査" not in _text(row[14]):
            raise ValueError(f"神戸市統計書の{year}年が国勢調査の値ではありません")
        population[year], households[year] = float(row[7]), float(row[6])
    if not set(range(FIRST_YEAR, KOBE_BOOK_TO + 1)) | set(BEFORE_1950) <= set(population):
        raise ValueError("神戸市統計書の表2-10の年がそろっていません")
    return population, households, got


def _kyoto() -> tuple[ByYear, ByYear, Downloaded]:
    """京都市「推計人口 長期時系列データ」の、京都市の各年10月の人口・世帯数（1920年から）。"""
    got = download(KYOTO_URL, KYOTO_TREND, "OD_longterm.xlsx")
    sheet = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True).worksheets[0]
    rows = [list(row[:14]) for row in sheet.iter_rows(values_only=True)]
    header = [_text(cell) for cell in rows[7]]
    if header[2:8] != ["市区町村コード", "区域", "年", "月", "推計世帯数", "推計人口"]:
        raise ValueError(f"京都市の長期時系列データの列が想定と違います: {header}")
    population: ByYear = {}
    households: ByYear = {}
    for row in rows[9:]:
        if _text(row[2]) != "26100" or int(row[5]) != 10 or not 1920 <= int(row[4]) <= 2025:
            continue
        year = int(row[4])
        if year in population:
            raise ValueError(f"京都市の長期時系列データに{year}年10月の行が2つあります")
        if not isinstance(row[7], (int, float)):
            continue  # 「…」（資料なし）
        population[year] = float(row[7])
        if isinstance(row[6], (int, float)):
            households[year] = float(row[6])
    if not set(range(FIRST_YEAR, 2026)) | set(BEFORE_1950) <= set(population):
        raise ValueError("京都市の長期時系列データの年がそろっていません")
    missing = sorted(set(range(FIRST_YEAR, 2026)) - set(households))
    if missing:
        raise ValueError(f"京都市の長期時系列データに世帯数のない年があります: {missing}")
    return population, households, got


def _same(label: str, a: ByYear, b: ByYear, years: tuple[int, ...]) -> None:
    different = [(year, a[year], b[year]) for year in years if a[year] != b[year]]
    if different:
        raise ValueError(f"{label}が、2つの資料で違います: {different}")


def _series(place: str, key: str, title: str, unit: str, values: ByYear, period: tuple[int, int],
            sources: list[dict[str, str]], note: str) -> Series:
    points, missing = make_points(values, year_from=period[0], year_to=period[1])
    return Series(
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
        note=note,
        missing_years=missing,
    )


DORMITORY = (
    "1975年までの国勢調査は、会社などの独身寮を1棟で1世帯と数えていて、1980年からは1人を1世帯と数えるので、"
    "数え方が違う。"
)
KOBE_AREA = (
    "その年の市の区域の値。1951年に道場村・八多村・大沢村、1955年に長尾村、1958年に淡河村が神戸市に入り、"
    "その年からの値に含まれる（海の埋め立てでも市の広さは増えている）。"
)
KYOTO_AREA = (
    "その年の市の区域の値。1950年に大枝村・久我村・羽束師村、1957年に淀町など、1959年に久世村・大原野村、"
    "2005年に京北町が京都市に入り、そのあとの値に含まれる。"
)


def build() -> list[Series]:
    kobe_people, kobe_houses, kobe_got = _kobe()
    hyogo_people, hyogo_houses, trends = fetch_jp_hanshin_cities.hyogo_trends({KOBE: HOME_PLACES[KOBE]})
    new_people, new_houses, estimates = fetch_jp_hanshin_cities.hyogo_estimates({KOBE: HOME_PLACES[KOBE]})
    del trends  # 照合にだけ使う
    _same("神戸市の人口", kobe_people, hyogo_people[KOBE], tuple(range(1970, 2006, 5)))
    _same("神戸市の世帯数", kobe_houses, hyogo_houses[KOBE], tuple(range(1970, 2006, 5)))
    _same("神戸市の人口", kobe_people, new_people[KOBE], (2010, 2015, 2020))

    kyoto_people, kyoto_houses, kyoto_got = _kyoto()
    for place, people, houses in (
        (KOBE, new_people[KOBE], {**kobe_houses, **new_houses[KOBE]}),
        (KYOTO, kyoto_people, kyoto_houses),
    ):
        observations, _ = dashboard.read(place)
        _same(f"{HOME_PLACES[place]}の世帯数", houses, observations[dashboard.HOUSEHOLDS], (1995, 2000, 2010, 2015, 2020, 2025))
        ages = {year: sum(observations[code][year] for code in dashboard.AGES.values()) for year in (2020, 2025)}
        for year, known in ages.items():
            # 年齢3区分の合計は、年齢「不詳」の分だけ総人口より少ない
            if not 0.9 * people[year] <= known <= people[year]:
                raise ValueError(f"{HOME_PLACES[place]}の{year}年の人口が、国勢調査の年齢別人口と合いません")

    kobe_ref = source_ref(KOBE_BOOK, kobe_got, "神戸市統計書（令和7年度）表2-10 人口の推移（全市）")
    hyogo_ref = source_ref(
        fetch_jp_hanshin_cities.HYOGO_ESTIMATES, estimates, "兵庫県推計人口（神戸市、2010〜2025年の各年10月1日）"
    )
    kyoto_ref = source_ref(KYOTO_TREND, kyoto_got, "推計人口 長期時系列データ（京都市、各年10月）")
    kobe_note = (
        "各年10月1日現在。1950〜2009年は神戸市統計書の値（国勢調査の年は国勢調査、それ以外の年は推計人口、1998年は"
        "被災地人口実態調査）。2010年からは兵庫県推計人口の10月1日の値（国勢調査の年は国勢調査の値）。"
    )
    kyoto_note = (
        "各年10月1日現在。国勢調査の年は国勢調査の値、それ以外の年は、国勢調査の人口に毎月の出生・死亡や"
        "引っ越しを足し引きした市の推計人口。"
    )
    before_note = (
        "国勢調査（1947年は臨時国勢調査）の人口。その年の市の区域の値で、区域は今よりずっとせまい。{area}"
        "1945年の国勢調査はない。1950年からの値は population にある。"
    )
    out: list[Series] = []
    for place, people, houses, refs, note, area, before_area in (
        (
            KOBE,
            {y: v for y, v in kobe_people.items() if y <= KOBE_BOOK_TO} | new_people[KOBE],
            {y: v for y, v in kobe_houses.items() if y <= KOBE_BOOK_TO} | new_houses[KOBE],
            [kobe_ref, hyogo_ref],
            kobe_note,
            KOBE_AREA,
            "1929年・1941年・1947年にまわりの町や村が神戸市に入ったので、その分も増えている。",
        ),
        (
            KYOTO,
            kyoto_people,
            kyoto_houses,
            [kyoto_ref],
            kyoto_note,
            KYOTO_AREA,
            "1931年に伏見市など、まわりの市町村が京都市に入ったので、その分も増えている。",
        ),
    ):
        name = HOME_PLACES[place]
        period = (FIRST_YEAR, 2025)
        out.append(_series(place, "population", f"{name}の人口", "人", people, period, refs, note + area))
        out.append(
            _series(place, "households", f"{name}の世帯数", "世帯", houses, period, refs, note + area + DORMITORY)
        )
        before = {y: (kobe_people if place == KOBE else kyoto_people)[y] for y in BEFORE_1950}
        out.append(
            _series(
                place,
                "population_before_1950",
                f"{name}の人口（1947年まで、そのころの市の区域）",
                "人",
                before,
                (1920, 1949),
                refs[:1],
                before_note.format(area=before_area),
            )
        )
    return out

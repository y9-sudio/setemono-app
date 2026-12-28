"""宝塚市（兵庫県、JP-28214）が公表している Excel から、宝塚市の指標を作る（P3）。

- 人口・世帯数：「年別推計人口（昭和29年から）」（各年10月1日現在。国勢調査の年は国勢調査の値、
  それ以外の年は市の推計人口）。国勢調査のあとに見直された値（たとえば2024年）を使うため、
  統計書（下）の表 2-1 ではなく、このファイルを使う（統計書の表 2-1 は1992年の行に令和4年の値が
  入っているなど、版が古い）。
- 一般会計の歳入・歳出（決算）：「宝塚市統計書（令和7年版）」の表 16-1「歳入歳出決算の推移」（年度、千円）。
  統計書はオープンデータ（CC BY 4.0）として公開されている。

どちらも市のウェブサイトのファイルのダウンロード URL から取る（スクレイピングはしない）。
ファイルの URL は更新のたびに変わる（年別推計人口は nenbetus<年>.xls、統計書は版ごとのページ）。
取れなくなったら https://www.city.takarazuka.hyogo.jp/1060687/1060729/1009913/index.html と
同じページの「宝塚市統計書」のリンクを見て、URL を書き換える。
"""

from __future__ import annotations

import io

import openpyxl
import xlrd

from .common import Series, download, era_to_year, make_points, source_ref, to_halfwidth_digits

PLACE = "JP-28214"
PREFIX = "jp-28214"

POPULATION_SOURCE_ID = "jp-takarazuka-population-estimates"
POPULATION_URL = (
    "https://www.city.takarazuka.hyogo.jp/_res/projects/default_project/_page_/001/009/913/"
    "nenbetu/nenbetus2026.xls"
)

BOOK_SOURCE_ID = "jp-takarazuka-statistical-book"
BOOK_URL = (
    "https://www.city.takarazuka.hyogo.jp/_res/projects/default_project/_page_/001/063/009/"
    "r6/tshr07.xlsx"
)
FINANCE_SHEET = "16-1"
FINANCE_TITLE = "歳入歳出決算の推移"

ERAS = ("昭和", "平成", "令和")


def _era_year(text: object) -> int | None:
    """「29年」「元年」「２年」「31年」などの、元号の中の年を読む。"""
    if isinstance(text, (int, float)) and not isinstance(text, bool):
        return int(text)
    if not isinstance(text, str):
        return None
    cleaned = to_halfwidth_digits(text).replace("年", "").strip()
    if cleaned == "元":
        return 1
    return int(cleaned) if cleaned.isdigit() else None


def _population_rows() -> tuple[dict[int, float], dict[int, float], dict[int, str]]:
    got = download(POPULATION_URL, POPULATION_SOURCE_ID, "nenbetus2026.xls")
    sheet = xlrd.open_workbook(file_contents=got.body).sheet_by_index(0)
    if "推計世帯数・人口表" not in str(sheet.cell_value(0, 1)):
        raise ValueError(f"想定した表（年別 推計世帯数・人口表）ではありません: {sheet.cell_value(0, 1)}")
    if str(sheet.cell_value(6, 4)).strip() != "世帯数" or "総" not in str(sheet.cell_value(7, 5)):
        raise ValueError("列の見出し（世帯数・人口総数）が想定と違います")

    households: dict[int, float] = {}
    population: dict[int, float] = {}
    notes: dict[int, str] = {}
    era: str | None = None
    for r in range(8, sheet.nrows):
        row = sheet.row_values(r)
        if row[1] in ERAS:
            era = row[1]
        year_in_era = _era_year(row[2])
        # 「4月 1)」などの月の行（合併の時点の住民登録人口）は除く。「（令和元年）」は年の言いかえ
        month = str(row[3]).strip()
        if era is None or year_in_era is None or (month and "年" not in month):
            continue
        if not isinstance(row[5], float):
            continue
        year = era_to_year(era, year_in_era)
        if year in population:
            raise ValueError(f"{year}年の行が2つあります")
        households[year] = row[4]
        population[year] = row[5]
        notes[year] = str(row[8]).replace("　", "").replace(" ", "").strip()
    return households, population, notes


def _population_series() -> list[Series]:
    got = download(POPULATION_URL, POPULATION_SOURCE_ID, "nenbetus2026.xls")
    households, population, notes = _population_rows()
    census_years = sorted(year for year, note in notes.items() if "国勢調査" in note)
    common_note = (
        "各年10月1日現在。国勢調査の年（"
        + "・".join(str(year) for year in census_years if 1960 <= year <= 2025)
        + "年）は国勢調査の値、それ以外の年は宝塚市の推計人口（国勢調査の値に住民基本台帳の増減を"
        "足したもの）。宝塚市は1954年に宝塚町と良元村が合併してでき、1955年に長尾村・西谷村を編入した"
        "（旧長尾村の一部は伊丹市へ）。1960年からの区域はほぼ今と同じ。"
    )
    ref = source_ref(POPULATION_SOURCE_ID, got, "年別 推計世帯数・人口表（総数）")
    # 1954年の値は長尾村・西谷村を編入する前（区域が違う）なので、1955年から使う
    pop_points, pop_missing = make_points(population, year_from=1955)
    hh_points, hh_missing = make_points(households, year_from=1955)
    return [
        Series(
            id=f"{PREFIX}.population",
            place=PLACE,
            title="宝塚市の人口",
            unit="人",
            period="calendar_year",
            aggregation="point_in_time",
            reference_date="10-01",
            price_basis={"kind": "not_applicable"},
            points=pop_points,
            sources=[ref],
            note=common_note,
            missing_years=pop_missing,
        ),
        Series(
            id=f"{PREFIX}.households",
            place=PLACE,
            title="宝塚市の世帯数",
            unit="世帯",
            period="calendar_year",
            aggregation="point_in_time",
            reference_date="10-01",
            price_basis={"kind": "not_applicable"},
            points=hh_points,
            sources=[source_ref(POPULATION_SOURCE_ID, got, "年別 推計世帯数・人口表（世帯数）")],
            note=common_note
            + "1955・1960・1965・1970・1975・1980年の世帯数は、国勢調査の普通世帯数に準世帯の人員を"
            "足したもので、国勢調査の総世帯数とは違う（元の表の注）。",
            missing_years=hh_missing,
        ),
    ]


def _before_city_series() -> Series:
    """宝塚市になる前の4つの町村の国勢調査の人口（統計書の表 3-7）。"""
    got = download(BOOK_URL, BOOK_SOURCE_ID, "tshr07.xlsx")
    sheet = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)["3-7"]
    rows = [[c for c in row if c not in (None, "")] for row in sheet.iter_rows(values_only=True)]
    values: dict[int, float] = {}
    years: list[int] = []
    for row in rows:
        labels = ["".join(str(c).split()) for c in row]
        found = [
            era_to_year(label[:2], int(label[2:].rstrip("年")))
            for label in labels
            if label[:2] in ("大正", "昭和") and label[2:].rstrip("年").isdigit()
        ]
        if len(found) >= 4 and not years:
            years = found
        elif years and labels and labels[0] == "総数":
            counts = [float(c) for c in row[1:] if isinstance(c, (int, float))]
            if len(counts) != len(years):
                raise ValueError(f"表 3-7 の総数の列の数が年と合いません: {years} {counts}")
            values = dict(zip(years, counts))
            break
    if sorted(values) != [1920, 1925, 1930, 1935, 1950]:
        raise ValueError(f"表 3-7 の年が想定と違います: {sorted(values)}")
    points, _ = make_points(values, year_from=1920, year_to=1954)
    return Series(
        id=f"{PREFIX}.population_before_city",
        place=PLACE,
        title="宝塚市になる前の町村の人口（合計）",
        unit="人",
        period="calendar_year",
        aggregation="point_in_time",
        reference_date="10-01",
        price_basis={"kind": "not_applicable"},
        points=points,
        sources=[source_ref(BOOK_SOURCE_ID, got, "表3-7 年齢別人口（総数）")],
        note=(
            "のちに宝塚市になる町村の国勢調査の人口の合計（1920・1925・1930・1935・1950年）。"
            "あとで伊丹市へ分かれた地域を含むので、今の市の区域より広い。1940年はこの表にない。"
        ),
        missing_years=[],
    )


def _finance_series() -> list[Series]:
    got = download(BOOK_URL, BOOK_SOURCE_ID, "tshr07.xlsx")
    sheet = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)[FINANCE_SHEET]
    rows = [[cell for cell in row if cell not in (None, "")] for row in sheet.iter_rows(values_only=True)]
    rows = [row for row in rows if row]
    if not any(isinstance(row[0], str) and FINANCE_TITLE in row[0].replace("　", "") for row in rows):
        raise ValueError(f"シート {FINANCE_SHEET} が「{FINANCE_TITLE}」ではありません")
    if not any(isinstance(row[0], str) and "1,000円" in row[0] for row in rows):
        raise ValueError("単位（1,000円）の表記が見つかりません")

    # 列：年度、歳入（総額・一般会計・特別会計）、歳出（総額・一般会計・特別会計）
    revenue: dict[int, float] = {}
    expenditure: dict[int, float] = {}
    era: str | None = None
    for row in rows:
        cells = list(row)
        if isinstance(cells[0], str) and cells[0] in ERAS:
            era = cells.pop(0)
        if era is None or len(cells) != 7:
            continue
        year_in_era = _era_year(cells[0])
        if year_in_era is None or not all(isinstance(v, (int, float)) for v in cells[1:]):
            continue
        fiscal_year = era_to_year(era, year_in_era)
        if fiscal_year in revenue:
            raise ValueError(f"{fiscal_year}年度の行が2つあります")
        revenue[fiscal_year] = float(cells[2])
        expenditure[fiscal_year] = float(cells[5])

    common_note = (
        "宝塚市の一般会計の決算額（年度、名目、千円）。特別会計（国民健康保険・介護保険など）と"
        "企業会計（水道・病院・下水道）は含まない。"
    )
    out: list[Series] = []
    for key, title, values, column in (
        ("general_account_revenue", "宝塚市の一般会計の歳入（決算）", revenue, "歳入・一般会計"),
        ("general_account_expenditure", "宝塚市の一般会計の歳出（決算）", expenditure, "歳出・一般会計"),
    ):
        points, missing = make_points(values)
        out.append(
            Series(
                id=f"{PREFIX}.{key}",
                place=PLACE,
                title=title,
                unit="千円",
                period="fiscal_year",
                aggregation="annual_flow",
                price_basis={"kind": "nominal"},
                points=points,
                sources=[source_ref(BOOK_SOURCE_ID, got, f"表16-1 歳入歳出決算の推移（{column}）")],
                note=common_note,
                missing_years=missing,
            )
        )
    return out


def build() -> list[Series]:
    return [*_population_series(), _before_city_series(), *_finance_series()]

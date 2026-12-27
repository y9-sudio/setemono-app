"""1960年より前（前史）の日本の指標を作る（P11：1920〜1959年生まれの主人公のため）。

- 総人口・高齢化率（1920〜1959年）：人口推計 長期時系列データ「我が国の推計人口（大正9年～平成12年）」
  （総務省統計局）。1960年からの jp.population（世界銀行）とは定義が少し違うので、別の系列にして
  1959年までを使う。
- 消費者物価指数（1947〜1960年）：2025年基準 消費者物価指数 長期時系列データ「持家の帰属家賃を除く総合」
  全国・年平均（総務省統計局）。1960年からの jp.cpi とは1960年の値でつなぐ（つなぐのはエンジン）。
- 月間現金給与総額（1947〜1970年）：労働政策研究・研修機構「早わかり グラフでみる長期労働統計」の表
  （もとは厚生労働省「毎月勤労統計調査」。事業所規模30人以上、サービス業を含まない）。
  1970年からの jp.nominal_wage_index とは1970年の値でつなぐ（つなぐのはエンジン）。
- 消費支出と世帯人員（1947〜1962年は全都市、1963〜1999年は全国・農林漁家世帯を除く）：
  家計調査の「過去に作成していた結果表」（総務省統計局）。2000年からの jp.household_consumption
  （農林漁家世帯を含む）とは調査の範囲が違うので、別の系列にする。

どれも公表されているファイルのダウンロード URL から取る。スクレイピングはしない。
"""

from __future__ import annotations

import csv
import io

import openpyxl
import xlrd

from .common import Downloaded, Series, download, make_points, source_ref

POPULATION_SOURCE_ID = "jp-stat-population-estimates"
POPULATION_URL = "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000000090261&fileKind=0"
AGE_URL = "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000000090263&fileKind=0"

CPI_SOURCE_ID = "jp-stat-consumer-price-index"
CPI_URL = "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000040482830&fileKind=1"

EARNINGS_SOURCE_ID = "jp-jilpt-long-term-labour-statistics"
EARNINGS_URL = "https://www.jil.go.jp/kokunai/statistics/timeseries/xls/g0401.xlsx"

HOUSEHOLD_SOURCE_ID = "jp-stat-family-income-expenditure-survey-history"
HOUSEHOLD_CITIES_URL = "https://www.stat.go.jp/data/kakei/longtime/zuhyou/18-01-a.xls"
HOUSEHOLD_NATIONAL_URL = "https://www.stat.go.jp/data/kakei/longtime/zuhyou/a18-1.xls"

NOT_APPLICABLE = {"kind": "not_applicable"}
LAST_YEAR = 1959


def _key(cell: object) -> str:
    if cell is None:
        return ""
    if isinstance(cell, float) and cell.is_integer():
        cell = int(cell)
    return "".join(str(cell).split())


def _number(cell: object) -> float | None:
    if isinstance(cell, (int, float)) and not isinstance(cell, bool):
        return float(cell)
    return None


def _head(rows: list[tuple[object, ...]], count: int) -> str:
    return "".join(_key(cell) for row in rows[:count] for cell in row)


def _population() -> list[Series]:
    got = download(POPULATION_URL, POPULATION_SOURCE_ID, "05k2-1.xlsx")
    sheet = openpyxl.load_workbook(io.BytesIO(got.body), data_only=True).worksheets[0]
    rows = list(sheet.iter_rows(values_only=True))
    head = _head(rows, 10)
    for phrase in ("男女別人口", "千人", "総人口"):
        if phrase not in head:
            raise ValueError(f"総人口の表の見出しに「{phrase}」が見つかりません")
    values: dict[int, float] = {}
    for row in rows[10:]:
        value = _number(row[3])
        if _key(row[1]).isdigit() and value is not None:
            values[int(_key(row[1]))] = value * 1000
    points, missing = make_points(values, year_from=1920, year_to=LAST_YEAR)

    ages = download(AGE_URL, POPULATION_SOURCE_ID, "05k2-3.xlsx")
    book = openpyxl.load_workbook(io.BytesIO(ages.body), data_only=True)
    aging: dict[int, float] = {}
    for name in ("男女計(大正9年～昭和15年)", "男女計(昭和22年～46年)"):
        table = list(book[name].iter_rows(values_only=True))
        years = next(row for row in table if sum(_key(c).isdigit() and len(_key(c)) == 4 for c in row) > 5)
        # 65歳以上の行は、人口（千人）と割合（%）の2つ。割合は後の行
        old = [row for row in table if "65歳以上" in "".join(_key(c) for c in row[:2])]
        if len(old) != 2:
            raise ValueError(f"{name}: 65歳以上の行が2つではありません（{len(old)}）")
        for year, value in zip(years, old[1]):
            number = _number(value)
            if _key(year).isdigit() and number is not None:
                aging[int(_key(year))] = number
    aging_points, aging_missing = make_points(aging, year_from=1920, year_to=LAST_YEAR)
    if not all(3 < value < 8 for _, value in aging_points):
        raise ValueError(f"65歳以上の割合が想定の範囲にありません: {aging_points}")

    return [
        Series(
            id="jp.population_before_1960",
            place="JP",
            title="日本の人口（1959年まで、人口推計）",
            unit="人",
            period="calendar_year",
            aggregation="point_in_time",
            reference_date="10-01",
            price_basis=NOT_APPLICABLE,
            points=points,
            sources=[
                source_ref(
                    POPULATION_SOURCE_ID,
                    got,
                    "我が国の推計人口（大正9年～平成12年）第1表 男女別人口（総人口）",
                )
            ],
            note=(
                "各年10月1日現在（1945年は11月1日現在）の総人口。もとの単位は千人。国勢調査のない年は推計。"
                "1945年からは沖縄県を含まない。1960年からは世界銀行の系列（jp.population）を使う。"
            ),
            missing_years=missing,
        ),
        Series(
            id="jp.aging_rate_before_1960",
            place="JP",
            title="高齢化率（1959年まで、人口推計）",
            unit="%",
            period="calendar_year",
            aggregation="point_in_time",
            reference_date="10-01",
            price_basis=NOT_APPLICABLE,
            points=aging_points,
            sources=[
                source_ref(
                    POPULATION_SOURCE_ID,
                    ages,
                    "我が国の推計人口（大正9年～平成12年）第3表 年齢（5歳階級及び3区分）別人口（65歳以上の割合）",
                )
            ],
            note=(
                "総人口に占める65歳以上の人の割合。1941〜1943年は年齢別の推計がなく、1944〜1946年は数え年の人口なので"
                "入れていない。1947年からは沖縄県を含まない。"
            ),
            missing_years=aging_missing,
        ),
    ]


def _cpi() -> Series:
    got = download(CPI_URL, CPI_SOURCE_ID, "cpi_2025base_all_less_imputed_rent.csv")
    rows = list(csv.reader(io.StringIO(got.body.decode("cp932"))))
    if "持家の帰属家賃を除く総合" not in rows[0][1]:
        raise ValueError(f"消費者物価指数の1列目が想定と違います: {rows[0][1]}")
    values = {int(row[0]): float(row[1]) for row in rows if row and row[0].strip().isdigit() and row[1].strip()}
    if values.get(2025) != 100:
        raise ValueError("消費者物価指数の基準（2025年=100）が想定と違います")
    points, missing = make_points(values, year_from=1947, year_to=1960)
    return Series(
        id="jp.cpi_before_1960",
        place="JP",
        title="消費者物価指数（持家の帰属家賃を除く総合、1960年まで）",
        unit="指数",
        period="calendar_year",
        aggregation="annual_average",
        price_basis={"kind": "nominal"},
        index_base={"period": "2025", "value": 100},
        points=points,
        sources=[
            source_ref(
                CPI_SOURCE_ID,
                got,
                "2025年基準 消費者物価指数 長期時系列データ 全国 年平均「持家の帰属家賃を除く総合」",
            )
        ],
        note="1947年からの系列。1960年からの jp.cpi（世界銀行）とは、1960年の値が合うようにつないで使う。",
        missing_years=missing,
    )


def _earnings() -> Series:
    got = download(EARNINGS_URL, EARNINGS_SOURCE_ID, "g0401.xlsx")
    sheet = openpyxl.load_workbook(io.BytesIO(got.body), data_only=True).worksheets[0]
    rows = list(sheet.iter_rows(values_only=True))
    column = "".join(_key(row[1]) for row in rows[:8])
    for phrase in ("現金給与総額", "30人以上", "サービス業を含まない", "円"):
        if phrase not in column:
            raise ValueError(f"現金給与総額の列の見出しに「{phrase}」が見つかりません: {column}")
    values: dict[int, float] = {}
    for row in rows[6:]:
        value = _number(row[1])
        if _key(row[0]).isdigit() and value is not None:
            values[int(_key(row[0]))] = value
    points, missing = make_points(values, year_from=1947, year_to=1970)
    return Series(
        id="jp.monthly_cash_earnings_before_1970",
        place="JP",
        title="月間現金給与総額（事業所規模30人以上、サービス業を含まない、1970年まで）",
        unit="円/月",
        period="calendar_year",
        aggregation="annual_average",
        price_basis={"kind": "nominal"},
        points=points,
        sources=[
            source_ref(
                EARNINGS_SOURCE_ID,
                got,
                "早わかり グラフでみる長期労働統計「表 現金給与総額、きまって支給する給与」"
                "（厚生労働省「毎月勤労統計調査」）",
            )
        ],
        note=(
            "常用労働者1人平均。1970年からの名目賃金指数（jp.nominal_wage_index）とは、1970年の値が合うようにつないで使う。"
            "調査の範囲が違うので、つないだ値は推計として扱う。"
        ),
        missing_years=missing,
    )


def _household(got: Downloaded, columns: tuple[int, int, int]) -> tuple[dict[int, float], dict[int, float]]:
    """家計調査の旧い結果表（Excel）から、世帯人員と消費支出を読む。"""
    year_col, size_col, spend_col = columns
    sheet = xlrd.open_workbook(file_contents=got.body).sheet_by_index(0)
    rows = [tuple(sheet.row_values(r)) for r in range(sheet.nrows)]
    first = next(r for r, row in enumerate(rows) if (_number(row[year_col]) or 0) >= 1946)
    for column, phrase in ((size_col, "世帯人員"), (spend_col, "消費支出")):
        heading = "".join(_key(row[column]) for row in rows[:first])
        if phrase not in heading:
            raise ValueError(f"家計調査の表の{column}列目が「{phrase}」ではありません: {heading}")
    size: dict[int, float] = {}
    spend: dict[int, float] = {}
    for row in rows[first:]:
        year, people, yen = (_number(row[c]) for c in columns)
        # 1946年は8〜12月の平均で、世帯人員がないので使わない
        if year is not None and people is not None and yen is not None and 1947 <= year <= 2025:
            size[int(year)], spend[int(year)] = people, yen
    return size, spend


def _household_series() -> list[Series]:
    out: list[Series] = []
    for suffix, url, filename, columns, span, scope, locator, note in (
        (
            "cities_before_1963",
            HOUSEHOLD_CITIES_URL,
            "18-01-a.xls",
            (1, 3, 5),
            (1947, 1962),
            "全都市、1962年まで",
            "18-1-a 1世帯当たり年平均1か月間の支出（全都市、昭和21年～37年）",
            "都市に住む世帯だけの値。1950年までの消費支出は「負担費」などを含まない（表の注による）。",
        ),
        (
            "nonfarm_before_2000",
            HOUSEHOLD_NATIONAL_URL,
            "a18-1.xls",
            (1, 3, 6),
            (1963, 1999),
            "農林漁家世帯を除く、1999年まで",
            "18-1 1世帯当たり年平均1か月間の支出（二人以上の世帯、昭和38年～）",
            "全国の二人以上の世帯のうち、農林漁家世帯を除く値。",
        ),
    ):
        got = download(url, HOUSEHOLD_SOURCE_ID, filename)
        size, spend = _household(got, columns)
        for key, title, unit, basis, values in (
            ("household_consumption", "消費支出（1世帯の1か月平均", "円/月", {"kind": "nominal"}, spend),
            ("household_size", "世帯人員（1世帯平均", "人", NOT_APPLICABLE, size),
        ):
            points, missing = make_points(values, year_from=span[0], year_to=span[1])
            out.append(
                Series(
                    id=f"jp.{key}_{suffix}",
                    place="JP",
                    title=f"{title}、{scope}）",
                    unit=unit,
                    period="calendar_year",
                    aggregation="annual_average",
                    price_basis=basis,
                    points=points,
                    sources=[source_ref(HOUSEHOLD_SOURCE_ID, got, locator)],
                    note=note + "2000年からの系列（農林漁家世帯を含む）とは範囲が違うので、別の系列にしている。",
                    missing_years=missing,
                )
            )
    return out


def build() -> list[Series]:
    return [*_population(), _cpi(), _earnings(), *_household_series()]

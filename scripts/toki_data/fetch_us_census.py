"""米国国勢調査局（Census Bureau）のファイルから、アメリカの社会の指標を作る（P2：波及ルールの検証用）。

- 一人暮らし世帯の割合：Historical Households Tables の HH-4（Households by Size: 1960 to Present）
- 小売に占めるネット通販の割合（EC化率）：Quarterly Retail E-Commerce Sales の時系列（季節調整なし）
"""

from __future__ import annotations

import io
import re

import openpyxl
import xlrd

from .common import Series, download, make_points, round_value, source_ref

HOUSEHOLDS_SOURCE_ID = "us-census-cps-households"
HOUSEHOLDS_URL = "https://www2.census.gov/programs-surveys/demo/tables/families/time-series/households/hh4.xls"

ECOMMERCE_SOURCE_ID = "us-census-ecommerce"
ECOMMERCE_URL = "https://www.census.gov/retail/mrts/www/data/excel/tsnotadjustedsales.xlsx"


def _one_person_households() -> Series:
    got = download(HOUSEHOLDS_URL, HOUSEHOLDS_SOURCE_ID, "hh4.xls")
    sheet = xlrd.open_workbook(file_contents=got.body).sheet_by_index(0)
    header = next(i for i in range(sheet.nrows) if sheet.cell_value(i, 0) == "Year")
    if sheet.cell_value(header, 1) != "All households" or sheet.cell_value(header + 1, 2) != "One":
        raise ValueError("HH-4 の見出しが想定と違います")
    values: dict[int, float] = {}
    revised: set[int] = set()
    for i in range(header + 2, sheet.nrows):
        label = str(sheet.cell_value(i, 0)).strip()
        match = re.fullmatch(r"(\d{4})(?:\.0)?([rst]?)", label)
        if match is None:
            continue
        year, mark = int(match.group(1)), match.group(2)
        total, one = sheet.cell_value(i, 1), sheet.cell_value(i, 2)
        # 同じ年に2行あるとき（r＝最新の国勢調査の人口で改訂した値）は改訂値を使う
        if year in revised:
            continue
        values[year] = round_value(float(one) / float(total) * 100, 1)
        if mark == "r":
            revised.add(year)
    points, missing = make_points(values)
    return Series(
        id="us.one_person_household_share",
        place="US",
        title="一人暮らし世帯の割合",
        unit="%（世帯に占める割合）",
        period="calendar_year",
        aggregation="point_in_time",
        reference_date="03-01",
        price_basis={"kind": "not_applicable"},
        points=points,
        sources=[source_ref(HOUSEHOLDS_SOURCE_ID, got, "Table HH-4 の One ÷ All households")],
        note="Current Population Survey の3月・年次社会経済補足調査（CPS ASEC）による。1人の世帯の数を全世帯数で割った値。同じ年に改訂値（r）があるときは改訂値を使う。2025年は人口推計の方法の更新を含む（表の注 t）。基準日 03-01 は3月の調査を表すための便宜上の値。",
        missing_years=missing,
    )


def _ecommerce_share() -> Series:
    got = download(ECOMMERCE_URL, ECOMMERCE_SOURCE_ID, "tsnotadjustedsales.xlsx")
    sheet = openpyxl.load_workbook(io.BytesIO(got.body), data_only=True).worksheets[0]
    quarters: dict[int, dict[int, tuple[float, float]]] = {}
    for row in sheet.iter_rows(values_only=True):
        label = str(row[1] or "")
        match = re.fullmatch(r"(\d)(?:st|nd|rd|th) quarter (\d{4})(?:\(p\))?", label.strip())
        if match is None:
            continue
        total, ecommerce = row[2], row[3]
        if not isinstance(total, (int, float)) or not isinstance(ecommerce, (int, float)):
            continue
        quarters.setdefault(int(match.group(2)), {})[int(match.group(1))] = (
            float(total),
            float(ecommerce),
        )
    # 4四半期がそろった年だけ、通年の合計どうしで割る
    values = {
        year: round_value(
            sum(e for _, e in q.values()) / sum(t for t, _ in q.values()) * 100, 1
        )
        for year, q in quarters.items()
        if sorted(q) == [1, 2, 3, 4]
    }
    if not values:
        raise ValueError("ネット通販の四半期データを読めませんでした")
    points, missing = make_points(values)
    return Series(
        id="us.ecommerce_share",
        place="US",
        title="小売に占めるネット通販の割合（EC化率）",
        unit="%",
        period="calendar_year",
        aggregation="annual_flow",
        price_basis={"kind": "not_applicable"},
        points=points,
        sources=[source_ref(ECOMMERCE_SOURCE_ID, got, "Estimated Quarterly U.S. Retail Sales（Not Adjusted）の Total と E-commerce")],
        note="四半期の小売売上高（季節調整なし、名目）を年で合計し、ネット通販の売上高の割合を出した（加工値）。四半期の公表は1999年10〜12月期から。",
        missing_years=missing,
    )


def build() -> list[Series]:
    return [_one_person_households(), _ecommerce_share()]

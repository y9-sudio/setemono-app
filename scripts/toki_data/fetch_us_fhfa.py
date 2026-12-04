"""FHFA House Price Index（All-Transactions、全米）の四半期値から年平均を作る。

ファイル：hpi_at_us_and_census.csv（列：地域, 年, 四半期, 指数。見出し行なし）。
基準は 1980年第1四半期＝100（ファイルの USA,1980,1 が 100.00 であることを確かめてから使う）。
"""

from __future__ import annotations

import csv
import io
from collections import defaultdict

from .common import Series, download, make_points, round_value, source_ref

SOURCE_ID = "us-fhfa-hpi"
URL = "https://www.fhfa.gov/hpi/download/quarterly_datasets/hpi_at_us_and_census.csv"


def build() -> list[Series]:
    got = download(URL, SOURCE_ID, "hpi_at_us_and_census.csv")
    quarters: dict[int, dict[int, float]] = defaultdict(dict)
    for row in csv.reader(io.StringIO(got.body.decode("utf-8"))):
        if not row or row[0] != "USA":
            continue
        region, year, quarter, value = row
        quarters[int(year)][int(quarter)] = float(value)

    if quarters.get(1980, {}).get(1) != 100.0:
        raise ValueError("基準（1980年第1四半期＝100）を確認できません")

    # 4つの四半期がそろった年だけ年平均にする（元の資料にあわせて小数第2位まで）
    annual = {
        year: round_value(sum(q.values()) / 4, 2)
        for year, q in quarters.items()
        if sorted(q) == [1, 2, 3, 4]
    }
    points, missing = make_points(annual)
    return [
        Series(
            id="us.house_price_index",
            place="US",
            title="住宅価格指数（FHFA、全取引）",
            unit="指数",
            period="calendar_year",
            aggregation="annual_average",
            price_basis={"kind": "nominal"},
            index_base={"period": "1980Q1", "value": 100},
            points=points,
            sources=[source_ref(SOURCE_ID, got, "hpi_at_us_and_census.csv の USA 行（四半期、季節調整なし）")],
            note="四半期の指数を単純平均して年の値にした（小数第2位まで）。",
            missing_years=missing,
        )
    ]

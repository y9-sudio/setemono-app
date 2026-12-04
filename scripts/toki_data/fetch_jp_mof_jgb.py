"""財務省「国債金利情報」の日次データ（jgbcm_all.csv）から、10年国債の利回りの年平均を作る。

CSV は Shift_JIS（cp932）。1行目は表題、2行目は見出し、3行目から「基準日（和暦 S49.9.24 の形）, 1年, …」。
値のない日は "-"。10年の列に値がそろっている年だけを使う（10年の値は1986年7月から）。
"""

from __future__ import annotations

import csv
import io
from collections import defaultdict

from .common import ERA_LETTERS, Series, download, era_to_year, make_points, round_value, source_ref

SOURCE_ID = "jp-mof-jgb-interest-rates"
URL = "https://www.mof.go.jp/jgbs/reference/interest_rate/data/jgbcm_all.csv"


def _year_of(date_text: str) -> int:
    """「S49.9.24」のような和暦の基準日から西暦の年を返す。"""
    year_text, _month, _day = date_text[1:].split(".")
    return era_to_year(ERA_LETTERS[date_text[0]], int(year_text))


def build() -> list[Series]:
    got = download(URL, SOURCE_ID, "jgbcm_all.csv")
    rows = list(csv.reader(io.StringIO(got.body.decode("cp932"))))
    header = rows[1]
    if header[0] != "基準日" or header[10] != "10年":
        raise ValueError(f"見出しが想定と違います: {header}")

    by_year: dict[int, list[float]] = defaultdict(list)
    first_year_with_value: int | None = None
    for row in rows[2:]:
        if not row or not row[0]:
            continue
        year = _year_of(row[0])
        if row[10] == "-":
            if first_year_with_value is not None:
                raise ValueError(f"{row[0]}：10年の値が途中で欠けています")
            continue
        if first_year_with_value is None:
            first_year_with_value = year
        by_year[year].append(float(row[10]))

    # 値が始まった年（年の途中から）は年平均にしない
    annual = {
        year: round_value(sum(values) / len(values), 3)
        for year, values in by_year.items()
        if year != first_year_with_value
    }
    points, missing = make_points(annual)
    return [
        Series(
            id="jp.jgb_10y_yield",
            place="JP",
            title="10年国債利回り（長期金利）",
            unit="%（年率）",
            period="calendar_year",
            aggregation="annual_average",
            price_basis={"kind": "nominal"},
            points=points,
            sources=[source_ref(SOURCE_ID, got, "jgbcm_all.csv の「10年」列（日次）")],
            note=f"日次の値（財務省が公表した日）の単純平均（小数第3位まで）。10年の値が始まった {first_year_with_value} 年は年の途中からなので除いた。",
            missing_years=missing,
        )
    ]

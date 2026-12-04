"""FRB の H.15（Selected Interest Rates）から、FF金利と10年国債利回りの年平均を作る。

H.15 のページにある XML 一式（FRB_h15_xml.zip）を使う。Data Download Program の
「preformatted data package」は 2027年3月31日に終了予定と案内されているため使わない。
年次系列（*_N.A）は、営業日の値の平均（H.15 の注記「Weekly, monthly and annual rates are
averages of business days unless otherwise noted」による）。
"""

from __future__ import annotations

import io
import xml.etree.ElementTree as ET
import zipfile

from .common import Series, download, make_points, round_value, source_ref

SOURCE_ID = "us-frb-h15"
URL = "https://www.federalreserve.gov/releases/h15/data/FRB_h15_xml.zip"

FRB_OBS = "{http://www.federalreserve.gov/structure/compact/common}Obs"


FREQ_ANNUAL = "203"
FREQ_MONTHLY = "129"


def _series_values(xml_bytes: bytes, series_name: str, freq: str) -> dict[str, float]:
    """H15_data.xml から1つの系列を読み、{TIME_PERIOD: 値} を返す。"""
    values: dict[str, float] = {}
    for _, element in ET.iterparse(io.BytesIO(xml_bytes), events=("end",)):
        if not element.tag.endswith("}Series") or element.get("SERIES_NAME") != series_name:
            continue
        if element.get("FREQ") != freq:
            raise ValueError(f"{series_name}: 頻度（FREQ={freq}）が想定と違います")
        if element.get("UNIT") != "Percent:_Per_Year" or element.get("UNIT_MULT") != "1":
            raise ValueError(f"{series_name}: 単位が想定と違います")
        for obs in element.iter(FRB_OBS):
            value = obs.get("OBS_VALUE")
            if obs.get("OBS_STATUS") != "A" or value in (None, "", "ND"):
                continue
            values[obs.get("TIME_PERIOD", "")] = float(value)
        return values
    raise ValueError(f"{series_name} が XML にありません")


def _annual_values(xml_bytes: bytes, series_code: str) -> tuple[dict[int, float], list[int]]:
    """年次系列（*_N.A）を読む。年次系列が始まる前の年は、月次系列（*_N.M）の12か月がそろっていれば
    その単純平均で補う（2026-12-04 承認。年次系列は営業日の平均なので、集計方法が少し違う）。"""
    annual: dict[int, float] = {}
    for period, value in _series_values(xml_bytes, f"{series_code}_N.A", FREQ_ANNUAL).items():
        if not period.endswith("-12-31"):
            raise ValueError(f"{series_code}_N.A: 年次の日付が想定と違います: {period}")
        annual[int(period[:4])] = value

    months: dict[int, list[float]] = {}
    for period, value in _series_values(xml_bytes, f"{series_code}_N.M", FREQ_MONTHLY).items():
        months.setdefault(int(period[:4]), []).append(value)
    first_annual = min(annual)
    filled = sorted(
        year for year, values in months.items() if year < first_annual and len(values) == 12
    )
    for year in filled:
        annual[year] = round_value(sum(months[year]) / 12, 2)
    return annual, filled


def build() -> list[Series]:
    got = download(URL, SOURCE_ID, "FRB_h15_xml.zip")
    with zipfile.ZipFile(io.BytesIO(got.body)) as archive:
        xml_bytes = archive.read("H15_data.xml")

    out: list[Series] = []
    for name, series_code, title, note in (
        (
            "federal_funds_rate",
            "RIFSPFF",
            "FF金利（実効レート）",
            "Federal funds effective rate の年次系列（営業日の平均）。",
        ),
        (
            "treasury_10y_yield",
            "RIFLGFCY10",
            "10年国債利回り",
            "Market yield on U.S. Treasury securities at 10-year constant maturity の年次系列（営業日の平均）。",
        ),
    ):
        values, filled = _annual_values(xml_bytes, series_code)
        # 2026年は年の途中の値なので make_points で落とす（対象は2025年まで）
        points, missing = make_points(values)
        filled_in_range = [year for year in filled if any(y == year for y, _ in points)]
        locator = f"H15_data.xml の {series_code}_N.A"
        if filled_in_range:
            years = "・".join(str(year) for year in filled_in_range)
            note += f"{years}年は年次系列がないため、月次系列（{series_code}_N.M）の12か月の単純平均（小数第2位まで）。"
            locator += f"（{years}年は {series_code}_N.M）"
        out.append(
            Series(
                id=f"us.{name}",
                place="US",
                title=title,
                unit="%（年率）",
                period="calendar_year",
                aggregation="annual_average",
                price_basis={"kind": "nominal"},
                points=points,
                sources=[source_ref(SOURCE_ID, got, locator)],
                note=note,
                missing_years=missing,
            )
        )
    return out

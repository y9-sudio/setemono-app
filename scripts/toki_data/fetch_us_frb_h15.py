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

from .common import Series, download, make_points, source_ref

SOURCE_ID = "us-frb-h15"
URL = "https://www.federalreserve.gov/releases/h15/data/FRB_h15_xml.zip"

KF_SERIES = "{http://www.federalreserve.gov/structure/compact/H15_H15}Series"
FRB_OBS = "{http://www.federalreserve.gov/structure/compact/common}Obs"


def _annual_series(xml_bytes: bytes, series_name: str) -> dict[int, float]:
    values: dict[int, float] = {}
    found = False
    for _, element in ET.iterparse(io.BytesIO(xml_bytes), events=("end",)):
        if not element.tag.endswith("}Series") or element.get("SERIES_NAME") != series_name:
            continue
        found = True
        if element.get("FREQ") != "203":
            raise ValueError(f"{series_name}: 年次系列（FREQ=203）ではありません")
        if element.get("UNIT") != "Percent:_Per_Year" or element.get("UNIT_MULT") != "1":
            raise ValueError(f"{series_name}: 単位が想定と違います")
        for obs in element.iter(FRB_OBS):
            period = obs.get("TIME_PERIOD", "")
            value = obs.get("OBS_VALUE")
            if obs.get("OBS_STATUS") != "A" or value in (None, "", "ND"):
                continue
            if not period.endswith("-12-31"):
                raise ValueError(f"{series_name}: 年次の日付が想定と違います: {period}")
            values[int(period[:4])] = float(value)
        break
    if not found:
        raise ValueError(f"{series_name} が XML にありません")
    return values


def build() -> list[Series]:
    got = download(URL, SOURCE_ID, "FRB_h15_xml.zip")
    with zipfile.ZipFile(io.BytesIO(got.body)) as archive:
        xml_bytes = archive.read("H15_data.xml")

    out: list[Series] = []
    for name, series_name, title, note in (
        (
            "federal_funds_rate",
            "RIFSPFF_N.A",
            "FF金利（実効レート）",
            "Federal funds effective rate の年次系列（営業日の平均）。",
        ),
        (
            "treasury_10y_yield",
            "RIFLGFCY10_N.A",
            "10年国債利回り",
            "Market yield on U.S. Treasury securities at 10-year constant maturity の年次系列（営業日の平均）。",
        ),
    ):
        # 対象期間の最後の年（2025年）まで確定している年だけを使う。2026年は年の途中の値なので make_points で落とす
        points, missing = make_points(_annual_series(xml_bytes, series_name))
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
                sources=[source_ref(SOURCE_ID, got, f"H15_data.xml の {series_name}")],
                note=note,
                missing_years=missing,
            )
        )
    return out

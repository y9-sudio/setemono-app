"""財務省貿易統計「輸出入額の推移」から、日本の輸出額（相手国別）が名目GDPに占める割合を作る（P20）。

海外の景気が日本に届く強さ（packages/engine/src/macro/DESIGN.md）に使う。CSV は暦年・千円単位で、
3行目が見出し（Exp-<国の符号>／Imp-<国の符号>）、4行目が国の名前（英語の略称）、5行目から年ごとの値。
分母の名目GDPは世界銀行 World Development Indicators の NY.GDP.MKTP.CN（円）。
"""

from __future__ import annotations

import csv
import io

from .common import Series, download, make_points, round_value, source_ref
from .fetch_worldbank import SOURCE_ID as WDI_SOURCE_ID
from .fetch_worldbank import _indicator_values

SOURCE_ID = "jp-mof-trade-statistics"
BASE_URL = "https://www.customs.go.jp/toukei/suii/html/data"

# 指標の末尾 → （ファイル、国の符号、CSV の国名、日本語の国名、定義の注意）
PARTNERS = {
    "us": ("d42ca003", "304", "USA", "アメリカ", ""),
    "cn": ("d42ca001", "105", "CHINA", "中国", "香港・台湾は含まない（貿易統計では別の符号）。"),
    "kr": ("d42ca001", "103", "R KOREA", "韓国", ""),
    "de": (
        "d42ca005",
        "213",
        "GERMANY",
        "ドイツ",
        "旧東ドイツは別の符号（GERM DR）で、足していない。",
    ),
}


def parse_exports(text: str, code: str, name: str) -> dict[int, float]:
    """年 → その国への輸出額（千円）。見出しと国名が想定と違えば例外にする。"""
    rows = list(csv.reader(io.StringIO(text)))
    if "thousand yen" not in rows[1][0] or rows[2][0] != "Years":
        raise ValueError(f"見出しが想定と違います: {rows[1][:1]} {rows[2][:3]}")
    column = rows[2].index(f"Exp-{code}")
    if rows[3][column].strip() != name:
        raise ValueError(f"符号 {code} の国名が想定と違います: {rows[3][column]}")
    return {
        int(row[0]): float(row[column])
        for row in rows[4:]
        if row and row[0].strip().isdigit() and row[column].strip()
    }


def share_of_gdp(exports: dict[int, float], gdp: dict[int, float]) -> dict[int, float]:
    """輸出額（千円）÷ 名目GDP（円）を % にする（小数第3位まで）。両方の値がある年だけ。"""
    return {
        year: round_value(100 * value * 1000 / gdp[year], 3)
        for year, value in exports.items()
        if year in gdp
    }


def build() -> list[Series]:
    gdp, gdp_got = _indicator_values("JPN", "NY.GDP.MKTP.CN")
    out: list[Series] = []
    for key, (file, code, english, name, extra) in PARTNERS.items():
        got = download(f"{BASE_URL}/{file}.csv", SOURCE_ID, f"{file}.csv")
        exports = parse_exports(got.body.decode("cp932"), code, english)
        points, missing = make_points(share_of_gdp(exports, gdp))
        out.append(
            Series(
                id=f"jp.export_share_{key}",
                place="JP",
                title=f"{name}への輸出額（日本の名目GDPに対する割合）",
                unit="%",
                period="calendar_year",
                aggregation="annual_flow",
                price_basis={"kind": "nominal"},
                points=points,
                sources=[
                    source_ref(SOURCE_ID, got, f"{file}.csv の Exp-{code}（{english}、暦年、千円）"),
                    source_ref(WDI_SOURCE_ID, gdp_got, "NY.GDP.MKTP.CN（JPN、円）"),
                ],
                note=(
                    f"{name}への輸出額（財務省貿易統計）÷ 日本の名目GDP（世界銀行）を計算した値（小数第3位まで）。"
                    f"物の輸出だけで、サービスは含まない。{extra}"
                ),
                missing_years=missing,
            )
        )
    return out

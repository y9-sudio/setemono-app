"""世界銀行 World Development Indicators（API）から日本・アメリカの指標を作る。

API：https://api.worldbank.org/v2/country/<ISO3>/indicator/<指標コード>?format=json
キーは不要。指標の定義（名前・説明）と国のメタデータ（実質値の参照年）も API から読む。
"""

from __future__ import annotations

import json
import re

from .common import Series, download, make_points, source_ref

SOURCE_ID = "worldbank-wdi"
API = "https://api.worldbank.org/v2"

COUNTRIES = {"JP": "JPN", "US": "USA"}


def _indicator_values(iso3: str, code: str) -> tuple[dict[int, float], object]:
    url = f"{API}/country/{iso3}/indicator/{code}?format=json&per_page=200&date=1950:2030"
    got = download(url, SOURCE_ID, f"{iso3}_{code}.json")
    payload = json.loads(got.body)
    meta, rows = payload[0], payload[1] or []
    if meta.get("pages", 1) != 1:
        raise ValueError(f"{iso3} {code}: 1ページに収まっていません")
    values: dict[int, float] = {}
    for row in rows:
        if row["indicator"]["id"] != code or row["countryiso3code"] != iso3:
            raise ValueError(f"{iso3} {code}: 想定外の行です: {row}")
        if row["value"] is not None:
            values[int(row["date"])] = float(row["value"])
    return values, got


def _indicator_name(code: str) -> str:
    got = download(f"{API}/indicator/{code}?format=json", SOURCE_ID, f"indicator_{code}.json")
    return str(json.loads(got.body)[1][0]["name"])


def _reference_year(iso3: str) -> int:
    """実質 GDP（固定価格）の参照年。国のメタデータ Nationalaccountsreferenceyear を読む。"""
    got = download(
        f"{API}/sources/2/country/{iso3}/metadata?format=json", SOURCE_ID, f"country_{iso3}.json"
    )
    variable = json.loads(got.body)["source"][0]["concept"][0]["variable"][0]
    for item in variable["metatype"]:
        if item["id"] == "Nationalaccountsreferenceyear":
            return int(item["value"])
    raise ValueError(f"{iso3}: 国民経済計算の参照年がメタデータにありません")


def _series(
    place: str,
    code: str,
    name: str,
    title: str,
    unit: str,
    aggregation: str,
    price_basis: dict[str, object],
    *,
    reference_date: str | None = None,
    index_base: dict[str, object] | None = None,
    note: str | None = None,
) -> Series:
    iso3 = COUNTRIES[place]
    values, got = _indicator_values(iso3, code)
    points, missing = make_points(values)
    official_name = _indicator_name(code)
    locator = f"{code}（{official_name}）"
    return Series(
        id=f"{place.lower()}.{name}",
        place=place,
        title=title,
        unit=unit,
        period="calendar_year",
        aggregation=aggregation,
        reference_date=reference_date,
        price_basis=price_basis,
        index_base=index_base,
        points=points,
        sources=[source_ref(SOURCE_ID, got, locator)],
        note=note,
        missing_years=missing,
    )


def _cpi_base_year() -> str:
    name = _indicator_name("FP.CPI.TOTL")
    match = re.search(r"\((\d{4}) = 100\)", name)
    if match is None:
        raise ValueError(f"CPI の基準年を指標名から読めません: {name}")
    return match.group(1)


def build() -> list[Series]:
    na = {"kind": "not_applicable"}
    series: list[Series] = []
    for place in ("JP", "US"):
        series.append(
            _series(
                place,
                "SP.POP.TOTL",
                "population",
                "総人口",
                "人",
                "point_in_time",
                na,
                reference_date="07-01",
                note="年央の推計値で、住んでいる人をすべて数える定義（世界銀行の指標の説明による）。基準日 07-01 は年央を表すための便宜上の値。元データは国連の世界人口推計など。",
            )
        )
        series.append(
            _series(
                place,
                "SP.DYN.TFRT.IN",
                "total_fertility_rate",
                "合計特殊出生率",
                "人（女性1人あたり）",
                "annual_flow",
                na,
                note="元データは国連の世界人口推計など（世界銀行の指標の説明による）。",
            )
        )
        series.append(
            _series(
                place,
                "NY.GDP.MKTP.KN",
                "real_gdp",
                "実質GDP",
                "円" if place == "JP" else "ドル",
                "annual_flow",
                {"kind": "real", "baseYear": _reference_year(COUNTRIES[place])},
                note="自国通貨建ての固定価格（連鎖方式の値を参照年の価格に換算したもの。世界銀行の国別メタデータによる）。",
            )
        )
        series.append(
            _series(
                place,
                "FP.CPI.TOTL",
                "cpi",
                "消費者物価指数（総合）",
                "指数",
                "annual_average",
                na,
                index_base={"period": _cpi_base_year(), "value": 100},
                note="元データは IMF の国際金融統計（世界銀行の指標の説明による）。",
            )
        )
    # 日本だけで使う指標（為替は円ドル相場として日本側で持つ）
    series.append(
        _series(
            "JP",
            "SP.POP.65UP.TO.ZS",
            "aging_rate",
            "高齢化率（65歳以上人口の割合）",
            "%",
            "point_in_time",
            na,
            reference_date="07-01",
            note="総人口（年央の推計値）に占める65歳以上の割合。基準日 07-01 は年央を表すための便宜上の値。元データは国連の世界人口推計（世界銀行の指標の説明による）。",
        )
    )
    series.append(
        _series(
            "JP",
            "PA.NUS.FCRF",
            "usd_jpy",
            "円ドル相場",
            "円/ドル",
            "annual_average",
            {"kind": "nominal"},
            note="公式為替レートの期間平均（1ドルあたりの円）。元データは IMF の国際金融統計。",
        )
    )
    return series

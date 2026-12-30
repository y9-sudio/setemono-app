"""世界銀行 World Development Indicators（API）から日本・アメリカ・中国・韓国・ドイツの指標を作る。

API：https://api.worldbank.org/v2/country/<ISO3>/indicator/<指標コード>?format=json
キーは不要。指標の定義（名前・説明）と国のメタデータ（実質値の参照年）も API から読む。
"""

from __future__ import annotations

import json
import re

from .common import Series, download, make_points, source_ref

SOURCE_ID = "worldbank-wdi"
API = "https://api.worldbank.org/v2"

COUNTRIES = {"JP": "JPN", "US": "USA", "CN": "CHN", "KR": "KOR", "DE": "DEU"}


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
    """実質 GDP（固定価格）の参照年。国のメタデータ Nationalaccountsreferenceyear を読む。

    連鎖方式でない国（中国）は参照年がなく、固定価格の基準年（Nationalaccountsbaseyear）だけがある。
    """
    got = download(
        f"{API}/sources/2/country/{iso3}/metadata?format=json", SOURCE_ID, f"country_{iso3}.json"
    )
    variable = json.loads(got.body)["source"][0]["concept"][0]["variable"][0]
    items = {item["id"]: item["value"] for item in variable["metatype"]}
    for key in ("Nationalaccountsreferenceyear", "Nationalaccountsbaseyear"):
        if re.fullmatch(r"\d{4}", items.get(key, "")):
            return int(items[key])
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


AGING_NOTE = "総人口（年央の推計値）に占める65歳以上の割合。基準日 07-01 は年央を表すための便宜上の値。元データは国連の世界人口推計（世界銀行の指標の説明による）。"


def _spillover_series(place: str) -> list[Series]:
    """P2 の波及ルール（日米の遅れの検証）に使う指標。日本の高齢化率は P1 で作っているので、アメリカ分だけ足す。"""
    na = {"kind": "not_applicable"}
    out: list[Series] = []
    if place == "US":
        out.append(
            _series(
                "US",
                "SP.POP.65UP.TO.ZS",
                "aging_rate",
                "高齢化率（65歳以上人口の割合）",
                "%",
                "point_in_time",
                na,
                reference_date="07-01",
                note=AGING_NOTE,
            )
        )
    out.append(
        _series(
            place,
            "SP.POP.1564.TO.ZS",
            "working_age_share",
            "生産年齢人口（15〜64歳）の割合",
            "%",
            "point_in_time",
            na,
            reference_date="07-01",
            note="総人口（年央の推計値）に占める15〜64歳の割合。基準日 07-01 は年央を表すための便宜上の値。元データは国連の世界人口推計（世界銀行の指標の説明による）。",
        )
    )
    out.append(
        _series(
            place,
            "IT.NET.USER.ZS",
            "internet_users",
            "インターネット利用率",
            "%（人口に占める割合）",
            "annual_flow",
            na,
            note="過去3か月にインターネットを使った人の割合。元データは国際電気通信連合（ITU）（世界銀行の指標の説明による）。",
        )
    )
    out.append(
        _series(
            place,
            "IT.CEL.SETS.P2",
            "mobile_subscriptions",
            "携帯電話の契約数（100人あたり）",
            "件（100人あたり）",
            "end_of_period",
            na,
            note="携帯電話（公衆移動通信）の契約数を人口100人あたりで表したもの。元データは国際電気通信連合（ITU）（世界銀行の指標の説明による）。",
        )
    )
    return out


# P19：中国・韓国・ドイツ（2026-12-30 承認）。3か国とも同じ指標・同じ定義でそろえる
OTHER_COUNTRIES = {"CN": "人民元", "KR": "ウォン", "DE": "ユーロ"}
OTHER_CODES = (
    "SP.POP.TOTL",
    "SP.DYN.TFRT.IN",
    "SP.POP.65UP.TO.ZS",
    "SP.POP.1564.TO.ZS",
    "NY.GDP.MKTP.KN",
    "FP.CPI.TOTL",
    "SL.UEM.TOTL.ZS",
    "IT.NET.USER.ZS",
    "IT.CEL.SETS.P2",
)


def _other_country_series(place: str) -> list[Series]:
    na = {"kind": "not_applicable"}
    currency = OTHER_COUNTRIES[place]
    # 世界銀行の国別メタデータ（SpecialNotes）による
    gdp_note = {
        "DE": "1990年までの値は、旧西ドイツの成長率でさかのぼって計算したもの（世界銀行の国別メタデータによる）。",
        "CN": "香港・マカオ・台湾を含まない（世界銀行の国別メタデータによる）。",
    }.get(place, "")
    area = "香港・マカオ・台湾を含まない。" if place == "CN" else ""
    return [
        _series(
            place, "SP.POP.TOTL", "population", "総人口", "人", "point_in_time", na,
            reference_date="07-01",
            note="年央の推計値で、住んでいる人をすべて数える定義（世界銀行の指標の説明による）。基準日 07-01 は年央を表すための便宜上の値。元データは国連の世界人口推計など。" + area,
        ),
        _series(
            place, "SP.DYN.TFRT.IN", "total_fertility_rate", "合計特殊出生率", "人（女性1人あたり）",
            "annual_flow", na, note="元データは国連の世界人口推計など（世界銀行の指標の説明による）。",
        ),
        _series(
            place, "SP.POP.65UP.TO.ZS", "aging_rate", "高齢化率（65歳以上人口の割合）", "%",
            "point_in_time", na, reference_date="07-01", note=AGING_NOTE,
        ),
        _series(
            place, "NY.GDP.MKTP.KN", "real_gdp", "実質GDP", currency, "annual_flow",
            {"kind": "real", "baseYear": _reference_year(COUNTRIES[place])},
            note="自国通貨建ての固定価格（世界銀行の指標の説明による）。" + gdp_note,
        ),
        _series(
            place, "FP.CPI.TOTL", "cpi", "消費者物価指数（総合）", "指数", "annual_average", na,
            index_base={"period": _cpi_base_year(), "value": 100},
            note="元データは IMF の国際金融統計（世界銀行の指標の説明による）。",
        ),
        _series(
            place, "SL.UEM.TOTL.ZS", "unemployment_rate", "完全失業率（ILOの推計）", "%",
            "annual_average", na,
            note="国際労働機関（ILO）が、国ごとに違う調査を同じ定義にそろえて推計した値（モデルによる推計を含む）。1991年から。日本・アメリカの失業率（各国の労働力調査）とは作り方が違う。",
        ),
        *_spillover_series(place),
    ]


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
        # 日本の実質GDPは内閣府の国民経済計算から取る（fetch_jp_esri_gdp.py）。WDI の日本の系列は
        # 1969年と1970年のあいだにつなぎ目があり、1970年の伸びが実際と大きく違うため（2026-12-05 承認）
        if place == "US":
            series.append(
                _series(
                    place,
                    "NY.GDP.MKTP.KN",
                    "real_gdp",
                    "実質GDP",
                    "ドル",
                    "annual_flow",
                    {"kind": "real", "baseYear": _reference_year(COUNTRIES[place])},
                    note="自国通貨建ての固定価格（連鎖方式の値を参照年の価格に換算したもの。世界銀行の国別メタデータによる）。",
                )
            )
        # P2：波及ルールの検証に使う指標（日米とも同じ定義で比べる）
        series.extend(_spillover_series(place))
    # 日本だけで使う指標（アメリカの CPI は BLS、為替は円ドル相場として日本側で持つ）
    series.append(
        _series(
            "JP",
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
            note=AGING_NOTE,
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
    for place in OTHER_COUNTRIES:
        series.extend(_other_country_series(place))
    return series

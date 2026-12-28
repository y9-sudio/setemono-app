"""国土数値情報（地価公示データ、令和7年）から、市区町村の住宅地の地価を作る（P3、P5）。

- P3・P12：宝塚市と隣の5つの市の住宅地の平均価格と平均変動率（指標の時系列）
- P5：関東・関西・九州の都府県の全市区町村の住宅地の平均価格（場所ごとの時系列の表）。
  住宅購入のズームインで、どこで買うかを比べるために使う。

令和7年（2025年）の地価公示データ（L01-25、兵庫県）には、各標準地の昭和58年（1983年）からの毎年の
価格（円/m²、各年1月1日時点。選ばれていない年は 0）が入っている。これを使って、市ごとの住宅地
（用途区分 000）の標準地について、次の2本を作る。

- 平均価格：その年に価格のある標準地の単純平均（国土交通省の「平均価格」と同じ考え方）。
- 平均変動率：前の年と今年の両方に価格のある標準地について、前年からの変化率を平均したもの
  （国土交通省の「平均変動率」と同じ考え方）。

注意：使うのは2025年に残っている標準地だけで、途中でなくなった標準地の価格は入っていない。
そのため、古い年ほど標準地の数が少ない（宝塚市は1983年が7地点、2025年が48地点）。

2019年以降の国土数値情報（地価公示）は「オープンデータ（CC BY 4.0）」で、公共データ利用規約（第1.0版）が
適用される。2018年以前の年のファイルは「非商用」なので使わない。
"""

from __future__ import annotations

import io
import json
import zipfile
from typing import Any

from . import municipal_codes
from .common import (
    HANSHIN_CITIES,
    Downloaded,
    Series,
    download,
    in_range,
    make_points,
    round_value,
    source_ref,
)

SOURCE_ID = "jp-mlit-ksj-land-price"
URL = "https://nlftp.mlit.go.jp/ksj/gml/data/L01/L01-25/L01-25_{pref}_GML.zip"
GEOJSON = "L01-25_{pref}_GML/L01-25_{pref}.geojson"
DATA_YEAR = 2025
FIRST_YEAR = 1983

# 対象の市区町村（場所コード → 行政区域コード）
MUNICIPALITIES = {place: place.removeprefix("JP-") for place in HANSHIN_CITIES}
RESIDENTIAL = "000"

# 属性：L01_001 行政区域コード、L01_002 用途区分、L01_007 年、L01_061 選定状況（1983年からの各年）、
# L01_062〜 各年の価格
CODE, USE, YEAR, SELECTED = "L01_001", "L01_002", "L01_007", "L01_061"
FIRST_PRICE_COLUMN = 62


def _price_key(year: int) -> str:
    return f"L01_{FIRST_PRICE_COLUMN + year - FIRST_YEAR:03d}"


def _features(pref: str = "28") -> tuple[list[dict[str, Any]], Downloaded]:
    geojson = GEOJSON.format(pref=pref)

    def validate(body: bytes) -> None:
        with zipfile.ZipFile(io.BytesIO(body)) as archive:
            if geojson not in archive.namelist():
                raise ValueError(f"{geojson} がありません")

    got = download(
        URL.format(pref=pref), SOURCE_ID, f"L01-25_{pref}_GML.zip", validate=validate
    )
    with zipfile.ZipFile(io.BytesIO(got.body)) as archive:
        data = json.loads(archive.read(geojson).decode("utf-8"))
    features = [feature["properties"] for feature in data["features"]]
    if not features or any(props[YEAR] != DATA_YEAR for props in features):
        raise ValueError(f"{DATA_YEAR}年のデータではない地点があります")
    expected_flags = DATA_YEAR - FIRST_YEAR + 1
    for props in features:
        if len(props[SELECTED]) != expected_flags:
            raise ValueError(f"選定状況の桁数が {expected_flags} ではありません: {props[SELECTED]}")
        if props[_price_key(DATA_YEAR)] != props["L01_008"]:
            raise ValueError("2025年の価格の列が、当年価格（L01_008）と一致しません")
    return features, got


def _average_by_year(points_here: list[dict[str, Any]]) -> tuple[dict[int, float], dict[int, int]]:
    """その年に価格のある標準地の単純平均（国土交通省の「平均価格」と同じ考え方）と地点数。"""
    average: dict[int, float] = {}
    counts: dict[int, int] = {}
    for year in range(FIRST_YEAR, DATA_YEAR + 1):
        prices = [p[_price_key(year)] for p in points_here if p[_price_key(year)] > 0]
        if prices:
            average[year] = float(round(sum(prices) / len(prices)))
            counts[year] = len(prices)
    return average, counts


def build() -> list[Series]:
    features, got = _features()
    out: list[Series] = []
    for place, code in MUNICIPALITIES.items():
        points_here = [p for p in features if p[CODE] == code and p[USE] == RESIDENTIAL]
        if not points_here:
            raise ValueError(f"{code} の住宅地の標準地がありません")
        average, counts = _average_by_year(points_here)
        change: dict[int, float] = {}
        for year in range(FIRST_YEAR, DATA_YEAR + 1):
            if year > FIRST_YEAR:
                pairs = [
                    (p[_price_key(year - 1)], p[_price_key(year)])
                    for p in points_here
                    if p[_price_key(year - 1)] > 0 and p[_price_key(year)] > 0
                ]
                if pairs:
                    change[year] = round_value(
                        sum((now - before) / before * 100 for before, now in pairs) / len(pairs), 1
                    )
        count_note = (
            f"標準地の数は {FIRST_YEAR}年 {counts[FIRST_YEAR]}地点、{DATA_YEAR}年 {counts[DATA_YEAR]}地点。"
        )
        locator = f"L01-25_28（兵庫県）行政区域コード {code}、用途区分 000（住宅地）"
        common_note = (
            "地価公示（各年1月1日時点）。2025年の地価公示データに残っている標準地の、"
            "1983年からの価格を使って計算した。途中で廃止された標準地は含まないので、古い年ほど地点が少ない。"
            + count_note
        )
        avg_points, avg_missing = make_points(average)
        chg_points, chg_missing = make_points(change)
        out.append(
            Series(
                id=f"{place.lower()}.residential_land_price",
                place=place,
                title=f"{HANSHIN_CITIES[place]}の住宅地の平均価格（地価公示）",
                unit="円/m²",
                period="calendar_year",
                aggregation="point_in_time",
                reference_date="01-01",
                price_basis={"kind": "nominal"},
                points=avg_points,
                sources=[source_ref(SOURCE_ID, got, locator)],
                note=common_note + "平均価格は、その年に価格のある標準地の単純平均。",
                missing_years=avg_missing,
            )
        )
        out.append(
            Series(
                id=f"{place.lower()}.residential_land_price_change",
                place=place,
                title=f"{HANSHIN_CITIES[place]}の住宅地の平均変動率（地価公示）",
                unit="%",
                period="calendar_year",
                aggregation="point_in_time",
                reference_date="01-01",
                price_basis={"kind": "nominal"},
                points=chg_points,
                sources=[source_ref(SOURCE_ID, got, locator)],
                note=common_note
                + "平均変動率は、前の年と今年の両方に価格のある標準地の、前年からの変化率（%）の単純平均。",
                missing_years=chg_missing,
            )
        )
    return out


# P5：住宅購入で比べる地域（都道府県コード → 地方）。関東は1都6県、関西は2府4県、九州は7県（沖縄県は含めない）
REGIONS = {
    "kanto": ("関東", ["08", "09", "10", "11", "12", "13", "14"]),
    "kansai": ("関西", ["25", "26", "27", "28", "29", "30"]),
    "kyushu": ("九州", ["40", "41", "42", "43", "44", "45", "46"]),
}


def build_place_tables() -> list[dict[str, Any]]:
    """関東・関西・九州の市区町村ごとの住宅地の平均価格（場所ごとの時系列の表）。"""
    names, names_got = municipal_codes.load()
    places: dict[str, dict[str, Any]] = {}
    refs: list[dict[str, str]] = []
    total_points = 0
    for _key, (region_name, prefs) in REGIONS.items():
        for pref in prefs:
            features, got = _features(pref)
            refs.append(
                source_ref(SOURCE_ID, got, f"L01-25_{pref}（{names_pref(pref, names)}）用途区分 000（住宅地）")
            )
            by_code: dict[str, list[dict[str, Any]]] = {}
            for props in features:
                if props[USE] == RESIDENTIAL:
                    by_code.setdefault(props[CODE], []).append(props)
            for code, points_here in sorted(by_code.items()):
                if not code.startswith(pref):
                    raise ValueError(f"{pref} のファイルに別の都道府県の地点があります: {code}")
                municipality = names.get(code)
                if municipality is None:
                    raise ValueError(f"行政区域コード {code} の名前が団体コードの一覧にありません")
                average, counts = _average_by_year(points_here)
                points = [
                    {"year": year, "value": value, "kind": "fact"}
                    for year, value in sorted(average.items())
                    if in_range(year)
                ]
                if not points:
                    continue
                total_points += len(points_here)
                first, last = points[0]["year"], points[-1]["year"]
                places[f"JP-{code}"] = {
                    "name": municipality.name,
                    "parent": f"{municipality.prefecture}（{region_name}）",
                    "points": points,
                    "note": f"標準地の数は {first}年 {counts[first]}地点、{last}年 {counts[last]}地点。",
                }
    refs.append(source_ref(municipal_codes.SOURCE_ID, names_got, "R6.1.1現在の団体、R6.1.1政令指定都市（市区町村名）"))
    return [
        {
            "id": "jp.residential_land_price_by_municipality",
            "place": "JP",
            "title": "市区町村の住宅地の平均価格（地価公示、関東・関西・九州）",
            "unit": "円/m²",
            "period": "calendar_year",
            "aggregation": "point_in_time",
            "referenceDate": "01-01",
            "priceBasis": {"kind": "nominal"},
            "places": places,
            "sources": refs,
            "note": (
                "地価公示（各年1月1日時点）。2025年の地価公示データに残っている住宅地の標準地の、1983年からの価格の"
                "単純平均（その年に価格のある地点だけ）。途中で廃止された標準地は含まないので、古い年ほど地点が少なく、"
                "地点が1つもない年は値がない。政令指定都市は区ごと。住宅地の標準地がない市区町村は含まない。"
                f"関東は1都6県、関西は2府4県、九州は7県（沖縄県は含めない）。標準地は全部で {total_points} 地点。"
            ),
        }
    ]


def names_pref(pref: str, names: dict[str, municipal_codes.Municipality]) -> str:
    for code, municipality in names.items():
        if code.startswith(pref):
            return municipality.prefecture
    raise ValueError(f"都道府県 {pref} の名前がありません")

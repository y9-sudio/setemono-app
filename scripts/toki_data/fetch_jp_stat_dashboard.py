"""政府の「統計ダッシュボード」の API から、舞台の市町の世帯数・年齢3区分の人口・小売業の販売額を読む（P14）。

API は利用登録もキーも要らない。1つの市町につき1回だけ呼び、返ってきた JSON を data/raw/ に保存して使い回す
（短い時間に大量に呼ばない。利用規約）。

ここで指標にするのは、2012年からの小売業の年間商品販売額だけ。世帯数（1980〜1990年）は fetch_jp_osaka_cities.py、
2025年の年齢3区分は fetch_jp_census_municipal.py が、今までの値と合うことを確かめてから使う。
"""

from __future__ import annotations

import json
import urllib.parse

from .common import FORMER_CODES, HOME_PLACES, Downloaded, Series, download, make_points, source_ref

SOURCE_ID = "jp-stat-dashboard"
API_URL = "https://dashboard.e-stat.go.jp/api/1.0/Json/getData"

HOUSEHOLDS = "0202000000000010000"  # 世帯数（総数、国勢調査）
RETAIL = "0601010200000010010"  # 小売業年間商品販売額（百万円）
AGES = {
    "child_population_share": "0201010010000010010",  # 15歳未満人口
    "working_age_share": "0201010010000010020",  # 15〜64歳人口
    "aging_rate": "0201010010000010030",  # 65歳以上人口
}
CODES = (HOUSEHOLDS, RETAIL, *AGES.values())

# 小売業の販売額：販売額の対象の年（統計ダッシュボードの年）→ 調査の年と調査の名前。
# 2001・2003・2006年は商業統計の2002・2004・2007年の調査で、内閣府のデータ（retail_sales）と同じ値
SAME_AS_COMMERCE_CENSUS = {2001: 2002, 2003: 2004, 2006: 2007}
SURVEYS = {
    2011: (2012, "経済センサス‐活動調査"),
    2013: (2014, "商業統計調査"),
    2015: (2016, "経済センサス‐活動調査"),
    2020: (2021, "経済センサス‐活動調査"),
}
RETAIL_FROM = 2012
# 内閣府のデータは2014年の区域なので、そのあいだに合併した町の分も含む。統計ダッシュボードの町の値を足すと同じになる
MERGED_LATER = {"JP-26100": "JP-26381"}  # 京都市 ← 京北町（2005年4月）
# P16 で足した市のうち、2002年の調査より後に周りの町や村を編入した市。編入した町や村が多いので、1つずつは足さず、
# 内閣府のデータ（2014年の区域）より少し少ないことだけを確かめる
MERGED_MANY = {
    *("JP-25201", "JP-27140", "JP-29201", "JP-43100", "JP-08201", "JP-09201", "JP-10201", "JP-11100", "JP-14150"),
    *("JP-40203", "JP-01202", "JP-34100", "JP-15100", "JP-22100", "JP-22130", "JP-33100"),
}
# 統計ダッシュボードに、商業統計の年の値がない市
NO_EARLY_RETAIL: dict[str, set[int]] = {"JP-11100": {2001}}  # さいたま市（もとの3つの市の値もない）

Observations = dict[str, dict[int, float]]


def _validate(body: bytes) -> None:
    result = json.loads(body)["GET_STATS"]["RESULT"]
    if str(result["status"]) != "0":
        raise ValueError(f"統計ダッシュボードの応答がエラーです: {result}")


def read(place: str) -> tuple[Observations, Downloaded]:
    """1つの市町の、指標のコード → 年 → 値。"""
    region = place.removeprefix("JP-")
    query = urllib.parse.urlencode({"Lang": "JP", "IndicatorCode": ",".join(CODES), "RegionCode": region})
    got = download(f"{API_URL}?{query}", SOURCE_ID, f"{region}.json", validate=_validate)
    out: Observations = {code: {} for code in CODES}
    for item in json.loads(got.body)["GET_STATS"]["STATISTICAL_DATA"]["DATA_INF"]["DATA_OBJ"]:
        value = item["VALUE"]
        year, kind = int(value["@time"][:4]), value["@time"][4:]
        if value["@regionCode"] != region or kind != "CY00" or value["@isProvisional"] != "0":
            raise ValueError(f"{place} に想定と違う値があります: {value}")
        if year in out[value["@indicator"]]:
            raise ValueError(f"{place} の {value['@indicator']} の {year}年の値が2つあります")
        out[value["@indicator"]][year] = float(value["$"])
    return out, got


def read_joined(place: str) -> tuple[Observations, list[tuple[str, Downloaded]]]:
    """read と同じ。コードが変わった市と合併でできた市は、前のコードの値を足して、できる前の年に入れる。"""
    observations, got = read(place)
    former = [(f"JP-{code}", *read(f"JP-{code}")) for code in FORMER_CODES.get(place, ())]
    for indicator, values in observations.items():
        for year in set.intersection(*(set(found[indicator]) for _, found, _ in former)) if former else set():
            values.setdefault(year, sum(found[indicator][year] for _, found, _ in former))
    return observations, [(place, got), *((code, downloaded) for code, _, downloaded in former)]


def read_retail_only(place: str) -> dict[int, float]:
    """いまはない町の、小売業の販売額だけ（合併した市の値を確かめるため）。"""
    region = place.removeprefix("JP-")
    query = urllib.parse.urlencode({"Lang": "JP", "IndicatorCode": RETAIL, "RegionCode": region})
    got = download(f"{API_URL}?{query}", SOURCE_ID, f"{region}_retail.json", validate=_validate)
    items = json.loads(got.body)["GET_STATS"]["STATISTICAL_DATA"]["DATA_INF"]["DATA_OBJ"]
    return {int(item["VALUE"]["@time"][:4]): float(item["VALUE"]["$"]) for item in items}


def ref(got: Downloaded, code: str, place: str, label: str) -> dict[str, str]:
    region = place.removeprefix("JP-")
    return source_ref(SOURCE_ID, got, f"統計ダッシュボード API getData 指標コード {code}（{label}）地域コード {region}")


def build() -> list[Series]:
    # 商業統計の2002〜2007年の値が、内閣府のデータと同じことを確かめる（単位と市町の取り違えの検出）
    from . import fetch_jp_cao_municipal

    earlier = {series.place: dict(series.points) for series in fetch_jp_cao_municipal.build()}
    out: list[Series] = []
    for place, name in HOME_PLACES.items():
        observations, dashboards = read_joined(place)
        sales = observations[RETAIL]
        if set(sales) | NO_EARLY_RETAIL.get(place, set()) != set(SAME_AS_COMMERCE_CENSUS) | set(SURVEYS):
            raise ValueError(f"{name}の小売業の販売額の年が想定と違います: {sorted(sales)}")
        for year, survey in SAME_AS_COMMERCE_CENSUS.items():
            if year not in sales:
                continue
            if place in MERGED_MANY:  # あとで編入した町や村の分だけ、内閣府のデータより少ない
                if not 0.7 * earlier[place][survey] <= sales[year] <= earlier[place][survey]:
                    raise ValueError(f"{name}の{survey}年調査の販売額が、内閣府のデータと大きく違います")
                continue
            town = read_retail_only(MERGED_LATER[place]).get(year, 0) if place in MERGED_LATER else 0
            if sales[year] + town != earlier[place][survey]:
                raise ValueError(f"{name}の{survey}年調査の販売額が、内閣府のデータと違います")
        points, missing = make_points(
            {survey: sales[year] for year, (survey, _) in SURVEYS.items()}, year_from=RETAIL_FROM
        )
        surveys = "、".join(f"{survey}年は{kind}（{year}年の1年間の販売額）" for year, (survey, kind) in SURVEYS.items())
        caution = (
            "島本町の2014年の値（414億円）は、前後の調査（138億円・156億円）の3倍ほどで、理由は元の資料では"
            "確かめられない。"
            if place == "JP-27301"
            else ""
        )
        out.append(
            Series(
                id=f"{place.lower()}.retail_sales_since_2012",
                place=place,
                title=f"{name}の小売業の年間商品販売額（2012年からの調査）",
                unit="百万円",
                period="calendar_year",
                aggregation="annual_flow",
                price_basis={"kind": "nominal"},
                points=points,
                sources=[ref(got, RETAIL, code, "小売業年間商品販売額") for code, got in dashboards],
                note=f"調査のある年だけの値で、年は調査の年を表す。{surveys}。調査の方法と対象が、2007年までの"
                "商業統計調査とも、調査どうしでも違うので、2007年までの値（retail_sales）とは別の指標にしてあり、"
                f"増減をそのまま比べられない。{caution}",
                missing_years=missing,
            )
        )
    return out

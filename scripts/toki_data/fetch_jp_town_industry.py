"""政府の「統計ダッシュボード」の API から、舞台の市区町村の産業と仕事の指標を読む（P21）。

作る指標（舞台の市区町村ごとと、くらべるための全国）：

- census_unemployment_rate：国勢調査の完全失業率（%）＝ 完全失業者数 ÷ 労働力人口（1980〜2020年の5年ごと）
- secondary_industry_share：第2次産業（鉱業・建設業・製造業）で働く人の割合（%）＝
  第2次産業就業者数 ÷ 第1次・第2次・第3次産業就業者数の合計（産業を分類できない人を除く。住んでいる場所で数える）
- manufacturing_workers：製造業の事業所で働く人の数（人。工場などのある場所で数える。1980年から毎年）

失業率と第2次産業の割合は、62の市区町村をまとめた表（build_place_tables）も作る。家を買ってほかの市に移った主人公の
計算に使う（画面は、舞台の市区町村の指標しか読み込まないため）。

API は利用登録もキーも要らない。1回に読める指標は5つまでなので、1つの場所につき2回（国勢調査・製造業）だけ呼び、
返ってきた JSON を data/raw/ に保存して使い回す。
"""

from __future__ import annotations

import json
import urllib.parse
from typing import Any

from .common import (
    FORMER_CODES,
    HOME_PLACES,
    PREFECTURES,
    Downloaded,
    Series,
    download,
    make_points,
    prefecture_code,
    source_ref,
)
from .fetch_jp_stat_dashboard import API_URL, SOURCE_ID, _validate, ref

UNEMPLOYED = "0301100000020010010"  # 完全失業者数（国勢調査）
LABOUR_FORCE = "0301100000000010010"  # 労働力人口（国勢調査）
PRIMARY = "0301108000010110000"  # 第1次産業就業者数
SECONDARY = "0301108000010210000"  # 第2次産業就業者数
TERTIARY = "0301108000010310000"  # 第3次産業就業者数
MANUFACTURING = "0502040000000010010"  # 製造業従業者数
CENSUS_CODES = (UNEMPLOYED, LABOUR_FORCE, PRIMARY, SECONDARY, TERTIARY)
REQUESTS = {"census": CENSUS_CODES, "manufacturing": (MANUFACTURING,)}

NATIONAL = "JP"  # 全国（統計ダッシュボードの地域コードは 00000）
CENSUS_FROM, CENSUS_TO = 1980, 2020

Observations = dict[str, dict[int, float]]


def parse(body: bytes, region: str, codes: tuple[str, ...]) -> Observations:
    """API の応答 → 指標のコード → 年 → 値。"""
    out: Observations = {code: {} for code in codes}
    for item in json.loads(body)["GET_STATS"]["STATISTICAL_DATA"]["DATA_INF"]["DATA_OBJ"]:
        value = item["VALUE"]
        year, kind = int(value["@time"][:4]), value["@time"][4:]
        if value["@regionCode"] != region or kind != "CY00" or value["@isProvisional"] != "0":
            raise ValueError(f"地域 {region} に想定と違う値があります: {value}")
        if year in out[value["@indicator"]]:
            raise ValueError(f"地域 {region} の {value['@indicator']} の {year}年の値が2つあります")
        out[value["@indicator"]][year] = float(value["$"])
    return out


def merge_former(observations: Observations, former: list[Observations]) -> None:
    """市のコードが変わる前（合併の前は、もとの市町の合計）の値を、いまのコードの値がない年に入れる。"""
    for code, values in observations.items():
        years = set.intersection(*(set(found[code]) for found in former)) if former else set()
        for year in years:
            values.setdefault(year, sum(found[code][year] for found in former))


def percent(part: dict[int, float], *whole: dict[int, float]) -> dict[int, float]:
    """part ÷ whole の合計（%、小数2桁）。どれかがない年は作らない。"""
    return {
        year: round(100 * value / sum(w[year] for w in whole), 2)
        for year, value in part.items()
        if all(year in w for w in whole)
    }


def _region(place: str) -> str:
    return "00000" if place == NATIONAL else place.removeprefix("JP-")


def _read(region: str) -> tuple[Observations, dict[str, Downloaded]]:
    """1つの場所の値と、指標のコード → 取得の記録。"""
    found: Observations = {}
    downloads: dict[str, Downloaded] = {}
    for name, codes in REQUESTS.items():
        query = urllib.parse.urlencode({"Lang": "JP", "IndicatorCode": ",".join(codes), "RegionCode": region})
        got = download(f"{API_URL}?{query}", SOURCE_ID, f"{region}_{name}.json", validate=_validate)
        found.update(parse(got.body, region, codes))
        downloads.update(dict.fromkeys(codes, got))
    return found, downloads


def build() -> list[Series]:
    out: list[Series] = []
    for place, name in {NATIONAL: "", **HOME_PLACES}.items():
        region = _region(place)
        observations, got = _read(region)
        former = [(code, *_read(code)) for code in FORMER_CODES.get(place, ())]
        merge_former(observations, [found for _, found, _ in former])
        downloads = [(region, got), *((code, downloaded) for code, _, downloaded in former)]

        def refs(code: str, label: str) -> list[dict[str, str]]:
            return [ref(downloaded[code], code, area, label) for area, downloaded in downloads]

        of = f"{name}の" if name else ""
        joined = (
            "市のコードが変わる前（合併の前）の年は、前のコードの市町の値（合併の前は合計）を使う。" if former else ""
        )
        rate = percent(observations[UNEMPLOYED], observations[LABOUR_FORCE])
        share = percent(
            observations[SECONDARY], observations[PRIMARY], observations[SECONDARY], observations[TERTIARY]
        )
        census = [
            (
                "census_unemployment_rate",
                f"{of}完全失業率（国勢調査）",
                rate,
                refs(UNEMPLOYED, "完全失業者数（国勢調査）") + refs(LABOUR_FORCE, "労働力人口（国勢調査）"),
                "完全失業者数 ÷ 労働力人口（計算）。5年ごとの10月1日の調査で、住んでいる場所で数える。"
                "毎月の労働力調査の完全失業率（jp.unemployment_rate）とは調べ方が違い、少し高めに出るので、"
                "そのまま比べない。",
            ),
            (
                "secondary_industry_share",
                f"{of}第2次産業で働く人の割合（国勢調査）",
                share,
                refs(PRIMARY, "第１次産業就業者数")
                + refs(SECONDARY, "第２次産業就業者数")
                + refs(TERTIARY, "第３次産業就業者数"),
                "第2次産業（鉱業・建設業・製造業）の就業者数 ÷ 第1次・第2次・第3次産業の就業者数の合計（計算。"
                "産業を分類できない人を除く）。働く場所ではなく、住んでいる場所で数える。",
            ),
        ]
        for key, title, values, sources, note in census:
            points, missing = make_points(values, year_from=CENSUS_FROM, year_to=CENSUS_TO)
            if [year for year, _ in points] != list(range(CENSUS_FROM, CENSUS_TO + 1, 5)):
                raise ValueError(f"{name or '全国'}の{title}の年が想定と違います: {points}")
            out.append(
                Series(
                    id=f"{place.lower()}.{key}",
                    place=place,
                    title=title,
                    unit="%",
                    period="calendar_year",
                    aggregation="point_in_time",
                    price_basis={"kind": "not_applicable"},
                    points=points,
                    sources=sources,
                    reference_date="10-01",
                    note=note + joined,
                    missing_years=missing,
                )
            )
        points, missing = make_points(observations[MANUFACTURING], year_from=CENSUS_FROM)
        if len(points) < 30:
            raise ValueError(f"{name or '全国'}の製造業従業者数の年が少なすぎます: {len(points)}")
        out.append(
            Series(
                id=f"{place.lower()}.manufacturing_workers",
                place=place,
                title=f"{of}工場などの製造業で働く人の数",
                unit="人",
                period="calendar_year",
                aggregation="point_in_time",
                price_basis={"kind": "not_applicable"},
                points=points,
                sources=refs(MANUFACTURING, "製造業従業者数"),
                reference_date="12-31",
                note="製造業の事業所の従業者数。働く場所で数えるので、ほかの市から通う人を含む。工業統計調査・"
                "経済センサス‐活動調査・経済構造実態調査をつないだもので、調べ方と調べる日（年末か6月1日）が"
                "年によって違い、2020年より後はとくに前の年とそのまま比べられない。値のない年は埋めない。" + joined,
                missing_years=missing,
            )
        )
    return out


def build_place_tables() -> list[dict[str, Any]]:
    """市区町村ごとの失業率と第2次産業の割合を、1つずつの表にまとめる（値は build() と同じ）。"""
    series = {item.id: item for item in build()}
    _, downloads = _read("00000")
    out: list[dict[str, Any]] = []
    for key, title, codes in (
        ("census_unemployment_rate", "市区町村の完全失業率（国勢調査）", (UNEMPLOYED, LABOUR_FORCE)),
        (
            "secondary_industry_share",
            "市区町村の第2次産業で働く人の割合（国勢調査）",
            (PRIMARY, SECONDARY, TERTIARY),
        ),
    ):
        places = {
            place: {
                "name": name,
                "parent": PREFECTURES[prefecture_code(place)],
                "points": [
                    {"year": year, "value": value, "kind": "fact"}
                    for year, value in series[f"{place.lower()}.{key}"].points
                ],
            }
            for place, name in sorted(HOME_PLACES.items())
        }
        out.append(
            {
                "id": f"jp.{key}_by_municipality",
                "place": "JP",
                "title": title,
                "unit": "%",
                "period": "calendar_year",
                "aggregation": "point_in_time",
                "referenceDate": "10-01",
                "priceBasis": {"kind": "not_applicable"},
                "places": places,
                "sources": [
                    source_ref(
                        SOURCE_ID,
                        downloads[codes[0]],
                        f"統計ダッシュボード API getData 指標コード {'・'.join(codes)}"
                        "（地域コードごとの出典は、各市区町村の指標に書いた）",
                    )
                ],
                "note": f"舞台に選べる62の市区町村の {key} と同じ値を、1つの表にまとめたもの。",
            }
        )
    return out

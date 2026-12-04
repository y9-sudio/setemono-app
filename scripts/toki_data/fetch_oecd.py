"""OECD Data Explorer（SDMX API）から、日米を同じ定義で比べる労働の指標を作る（P2：波及ルールの検証用）。

- 女性の労働力率（15〜64歳）：DSD_LFS@DF_LFS_INDIC（Employment and unemployment by five-year age group
  and sex - indicators）の LF_RATE
- サービス業・工業で働く人の割合：DSD_ALFS@DF_ALFS_EMP（Employment by activities and status (ALFS)）の
  就業者数（GTU＝サービス業、BTF＝工業（建設業を含む））を、全産業の就業者数で割る

API：https://sdmx.oecd.org/public/rest/data/<データフロー>/<キー>?format=csvfile 。キーは不要。
"""

from __future__ import annotations

import csv
import io

from .common import Downloaded, Series, download, make_points, round_value, source_ref

SOURCE_ID = "oecd-data-explorer"
API = "https://sdmx.oecd.org/public/rest/data"

LFS_FLOW = "OECD.ELS.SAE,DSD_LFS@DF_LFS_INDIC,1.1"
LFS_KEY = "JPN+USA.LF_RATE.PT_POP_SUB.F.Y15T64.LF"
ALFS_FLOW = "OECD.SDD.TPS,DSD_ALFS@DF_ALFS_EMP,1.1"
ALFS_KEY = "JPN+USA.EMP.PS+IX.N+IX._T.Y_GE15._T._T+ATU+BTF+GTU.A"

PLACES = {"JPN": "JP", "USA": "US"}


def _rows(flow: str, key: str, filename: str) -> tuple[list[dict[str, str]], Downloaded]:
    got = download(f"{API}/{flow}/{key}?format=csvfile", SOURCE_ID, filename)
    rows = list(csv.DictReader(io.StringIO(got.body.decode("utf-8-sig"))))
    if not rows:
        raise ValueError(f"{flow}: データが空です")
    return rows, got


def _values(rows: list[dict[str, str]], **match: str) -> dict[int, float]:
    out: dict[int, float] = {}
    for row in rows:
        if all(row[column] == value for column, value in match.items()) and row["OBS_VALUE"]:
            period = row["TIME_PERIOD"]
            if len(period) != 4:
                raise ValueError(f"年次でない期間があります: {period}")
            out[int(period)] = float(row["OBS_VALUE"])
    return out


def _female_lfpr() -> list[Series]:
    rows, got = _rows(LFS_FLOW, LFS_KEY, "lfs_indic_female_lf_rate.csv")
    out: list[Series] = []
    for area, place in PLACES.items():
        points, missing = make_points(_values(rows, REF_AREA=area))
        out.append(
            Series(
                id=f"{place.lower()}.female_lfpr",
                place=place,
                title="女性の労働力率（15〜64歳）",
                unit="%",
                period="calendar_year",
                aggregation="annual_average",
                price_basis={"kind": "not_applicable"},
                points=points,
                sources=[source_ref(SOURCE_ID, got, f"{LFS_FLOW} の {LFS_KEY.replace('JPN+USA', area)}")],
                note="15〜64歳の女性人口に占める労働力人口（就業者＋失業者）の割合。各国の労働力調査を OECD がまとめたもの。",
                missing_years=missing,
            )
        )
    return out


def _chained_sector(
    persons: dict[int, float], index: dict[int, float]
) -> tuple[dict[int, float], list[int]]:
    """部門の就業者数（千人）を、公表のない年は指数でつなぐ。公表のある最初の年より前はその年から、
    最後の年より後はその年から、指数の比で延ばす。戻り値は（就業者数、指数でつないだ年）。"""
    first, last = min(persons), max(persons)
    values = dict(persons)
    chained: list[int] = []
    for year, value in index.items():
        if year in persons:
            continue
        anchor = first if year < first else last
        if first < year < last:
            raise ValueError(f"就業者数の途中の年が欠けています: {year}")
        values[year] = persons[anchor] * value / index[anchor]
        chained.append(year)
    return values, sorted(chained)


def _sector_shares() -> list[Series]:
    rows, got = _rows(ALFS_FLOW, ALFS_KEY, "alfs_emp_by_activity.csv")
    out: list[Series] = []
    for code, name, title, label in (
        ("GTU", "services_employment_share", "サービス業で働く人の割合", "サービス業（ISIC G〜U）"),
        ("BTF", "industry_employment_share", "工業で働く人の割合", "工業（ISIC B〜F、建設業を含む）"),
    ):
        for area, place in PLACES.items():
            total = _values(rows, REF_AREA=area, UNIT_MEASURE="PS", ACTIVITY="_T")
            sector = _values(rows, REF_AREA=area, UNIT_MEASURE="PS", ACTIVITY=code)
            locator = f"{ALFS_FLOW} の {area}.EMP.PS.N._T.Y_GE15._T.{code}.A ÷ {area}.EMP.PS.N._T.Y_GE15._T._T.A"
            note = f"15歳以上の就業者のうち{label}で働く人の割合。各国の労働力調査を OECD がまとめたもの。"
            if area == "JPN":
                # 日本は部門別の就業者数が 2003 年以降しかないため、それ以外の年は部門別の指数（2015年=100）でつなぐ
                index = _values(rows, REF_AREA=area, UNIT_MEASURE="IX", ACTIVITY=code)
                sector, chained = _chained_sector(sector, index)
                locator += f"（就業者数のない年は {area}.EMP.IX.IX._T.Y_GE15._T.{code}.A の指数でつなぐ）"
                published = [year for year in sector if year not in chained]
                spans = [
                    f"{years[0]}〜{years[-1]}年"
                    for years in (
                        [y for y in chained if y < min(published)],
                        [y for y in chained if y > max(published)],
                    )
                    if years
                ]
                note += (
                    f"日本は部門別の就業者数が {min(published)}〜{max(published)} 年しか公表されていないため、"
                    f"{'と'.join(spans)}は、その前後で公表のある年の就業者数に OECD の部門別就業者指数"
                    "（2015年=100）の比を掛けて推計してから割合を出した（加工値）。"
                )
            shares = {
                year: round_value(sector[year] / total[year] * 100, 1)
                for year in sector
                if year in total
            }
            points, missing = make_points(shares)
            out.append(
                Series(
                    id=f"{place.lower()}.{name}",
                    place=place,
                    title=title,
                    unit="%",
                    period="calendar_year",
                    aggregation="annual_average",
                    price_basis={"kind": "not_applicable"},
                    points=points,
                    sources=[source_ref(SOURCE_ID, got, locator)],
                    note=note,
                    missing_years=missing,
                )
            )
    return out


def build() -> list[Series]:
    return _female_lfpr() + _sector_shares()

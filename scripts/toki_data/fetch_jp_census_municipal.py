"""国勢調査の時系列データから、市区町村の年齢3区分の人口の割合を作る（P3）。

e-Stat「国勢調査 時系列データ 男女，年齢，配偶関係」第6表
「年齢（3区分），男女別人口及び年齢別割合 － 都道府県，市区町村（昭和55年～令和2年）」の兵庫県（da0628.xlsx）と
大阪府（da0627.xlsx）・京都府（da0626.xlsx）など、舞台のある都道府県のファイル。1980〜2020年の5年ごと。割合は年齢「不詳」を除いて計算されたもの（元の表の注）。
2015年と2020年は「原数値」のシートを使う（それより前の年と同じく、不詳を補完していない値）。
2025年の値はこのファイルにまだないので、統計ダッシュボードの年齢3区分の人口（国勢調査）から同じ計算で作る（P14）。
1980〜2020年も統計ダッシュボードから計算し、第6表の割合と同じになることを確かめる。
1950〜1975年は、国勢調査の報告書や市の表に載っている市だけ、年齢別の人数から同じ計算で作る（P18、census_age_books.py）。

e-Stat の「ファイル」のダウンロード URL（statInfId）から取る。スクレイピングはしない。
"""

from __future__ import annotations

import io

import openpyxl

from . import fetch_jp_stat_dashboard as dashboard
from .census_age_books import early_ages
from .common import (
    YEAR_FROM,
    FORMER_CODES,
    HOME_PLACES,
    PREFECTURES,
    Downloaded,
    Series,
    download,
    make_points,
    places_in,
    round_value,
    source_ref,
)

SOURCE_ID = "jp-stat-census"
# 都道府県 → (statInfId, ファイル名)
FILES = {
    "28": ("000001086002", "da0628.xlsx"),
    "27": ("000001086001", "da0627.xlsx"),
    "26": ("000001086000", "da0626.xlsx"),
    # P16 で足した20都道県
    "01": ("000001085975", "da0601.xlsx"),
    "04": ("000001085978", "da0604.xlsx"),
    "08": ("000001085982", "da0608.xlsx"),
    "09": ("000001085983", "da0609.xlsx"),
    "10": ("000001085984", "da0610.xlsx"),
    "11": ("000001085985", "da0611.xlsx"),
    "12": ("000001085986", "da0612.xlsx"),
    "13": ("000001085987", "da0613.xlsx"),
    "14": ("000001085988", "da0614.xlsx"),
    "15": ("000001085989", "da0615.xlsx"),
    "22": ("000001085996", "da0622.xlsx"),
    "23": ("000001085997", "da0623.xlsx"),
    "25": ("000001085999", "da0625.xlsx"),
    "29": ("000001086003", "da0629.xlsx"),
    "30": ("000001086004", "da0630.xlsx"),
    "33": ("000001086007", "da0633.xlsx"),
    "34": ("000001086008", "da0634.xlsx"),
    "40": ("000001086014", "da0640.xlsx"),
    "43": ("000001086017", "da0643.xlsx"),
    "47": ("000001086021", "da0647.xlsx"),
}
FILE_URL = "https://www.e-stat.go.jp/stat-search/file-download?statInfId={stat_id}&fileKind=0"
TABLE_TITLE = "年齢（3区分），男女別人口及び年齢別割合"

# 割合の列（0始まり）：総数の 15歳未満・15〜64歳・65歳以上
SHARE_COLUMNS = {
    "child_population_share": (16, "15歳未満", "年少人口（15歳未満）の割合"),
    "working_age_share": (17, "15～64歳", "生産年齢人口（15〜64歳）の割合"),
    "aging_rate": (18, "65歳以上", "高齢化率（65歳以上の人口の割合）"),
}


def _use_sheet(name: str) -> bool:
    # 2015・2020年は原数値と不詳補完値の2つのシートがある。原数値だけを使う
    return "不詳補完値" not in name


def fetch_file(pref: str) -> Downloaded:
    stat_id, filename = FILES[pref]
    return download(FILE_URL.format(stat_id=stat_id), SOURCE_ID, filename)


DASHBOARD_YEAR = 2025


def _shares_2025(place: str, table: dict[str, dict[int, float]]) -> tuple[dict[str, float], list[dict[str, str]]]:
    """統計ダッシュボードの年齢3区分の人口から、2025年の割合（年齢「不詳」を除く）を計算する。"""
    observations, dashboards = dashboard.read_joined(place)
    counts = {key: observations[code] for key, code in dashboard.AGES.items()}

    def share(key: str, year: int) -> float:
        return round_value(100 * counts[key][year] / sum(by_year[year] for by_year in counts.values()), 2)

    for key, by_year in table.items():
        for year, value in by_year.items():
            if abs(share(key, year) - value) > 0.011:  # 端数の丸めの差だけを許す
                raise ValueError(f"{place} の {year}年の {key} が、第6表と統計ダッシュボードで違います")
    refs = [
        dashboard.ref(got, "・".join(dashboard.AGES.values()), code, "15歳未満・15〜64歳・65歳以上人口")
        for code, got in dashboards
    ]
    return {key: share(key, DASHBOARD_YEAR) for key in table}, refs


def _build_prefecture(pref: str) -> list[Series]:
    got = fetch_file(pref)
    # コードが変わった市は、前のコードの行も使う。2つ以上の市や町が合併した市は、できる前の年の人数を足して割合を計算する
    municipalities = {place: (*FORMER_CODES.get(place, ()), place.removeprefix("JP-")) for place in places_in(pref)}
    merged: dict[str, dict[int, dict[str, list[float]]]] = {}
    book = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)
    values: dict[str, dict[str, dict[int, float]]] = {
        place: {key: {} for key in SHARE_COLUMNS} for place in municipalities
    }
    for sheet in book.worksheets:
        if not _use_sheet(sheet.title):
            continue
        rows = list(sheet.iter_rows(values_only=True))
        title = str(rows[1][0] or "")
        if TABLE_TITLE not in title or PREFECTURES[pref] not in title:
            raise ValueError(f"シート {sheet.title} が想定した表ではありません: {title}")
        header = next(row for row in rows[:12] if row[4] == "総数" and row[5] == "15歳未満")
        for key, (column, label, _) in SHARE_COLUMNS.items():
            if header[column] != label:
                raise ValueError(f"シート {sheet.title} の {column} 列が「{label}」ではありません")
        for row in rows:
            code = str(row[2]).strip() if row[2] is not None else ""
            for place, wanted in municipalities.items():
                if code not in wanted:
                    continue
                year = int(str(row[0]).removesuffix("年"))
                if len(wanted) > 2 and code != wanted[-1]:
                    merged.setdefault(place, {}).setdefault(year, {})[code] = [float(cell) for cell in row[5:8]]
                    continue
                for key, (column, _, _) in SHARE_COLUMNS.items():
                    if year in values[place][key]:
                        raise ValueError(f"{place} の {year}年の行が2つあります")
                    values[place][key][year] = round_value(float(row[column]), 2)

    for place, by_year in merged.items():
        for year, by_code in by_year.items():
            if set(by_code) != set(FORMER_CODES[place]):
                raise ValueError(f"{place} の{year}年に、合併する前の市や町がそろっていません")
            counts = [sum(column) for column in zip(*by_code.values(), strict=True)]
            for key, count in zip(SHARE_COLUMNS, counts, strict=True):
                if year in values[place][key]:
                    raise ValueError(f"{place} の{year}年の値が、合併の前と後の両方にあります")
                values[place][key][year] = round_value(100 * count / sum(counts), 2)
    out: list[Series] = []
    for place, by_key in values.items():
        latest, latest_refs = _shares_2025(place, by_key)
        early, early_refs = early_ages(place)
        early_years = "・".join(str(year) for year in early)
        for index, (key, (_, _, title)) in enumerate(SHARE_COLUMNS.items()):
            before = {year: round_value(100 * counts[index] / sum(counts), 2) for year, counts in early.items()}
            points, missing = make_points(
                {**before, **by_key[key], DASHBOARD_YEAR: latest[key]}, year_from=min([YEAR_FROM, *early])
            )
            out.append(
                Series(
                    id=f"{place.lower()}.{key}",
                    place=place,
                    title=f"{HOME_PLACES[place]}の{title}",
                    unit="%",
                    period="calendar_year",
                    aggregation="point_in_time",
                    reference_date="10-01",
                    price_basis={"kind": "not_applicable"},
                    points=points,
                    sources=[
                        source_ref(
                            SOURCE_ID,
                            got,
                            f"国勢調査 時系列データ 第6表（{PREFECTURES[pref]}、{FILES[pref][1]}）"
                            f"地域コード {'・'.join(municipalities[place])}",
                        ),
                        *latest_refs,
                        *early_refs,
                    ],
                    note="国勢調査（各年10月1日現在、5年ごと）。割合は年齢「不詳」を除いて計算した値"
                    "（2015・2020年は不詳を補完していない原数値）。2025年は、統計ダッシュボードの"
                    "年齢3区分の人口から同じ方法で計算した。"
                    + (
                        f"{early_years}年は、国勢調査の年齢別の人数（報告書や市の表）から同じ方法で計算した。"
                        "それ以外の1975年以前の値は、まだない。"
                        if early
                        else "1975年以前の値は、まだない。"
                    )
                    + ("合併して市になる前の値は、もとの市や町の合計から計算した。" if place in merged else ""),
                    missing_years=missing,
                )
            )
    return out


def build() -> list[Series]:
    return [series for pref in FILES for series in _build_prefecture(pref)]

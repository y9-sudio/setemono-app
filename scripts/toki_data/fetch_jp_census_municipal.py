"""国勢調査の時系列データから、市区町村の年齢3区分の人口の割合を作る（P3）。

e-Stat「国勢調査 時系列データ 男女，年齢，配偶関係」第6表
「年齢（3区分），男女別人口及び年齢別割合 － 都道府県，市区町村（昭和55年～令和2年）」の兵庫県のファイル
（da0628.xlsx）。1980〜2020年の5年ごと。割合は年齢「不詳」を除いて計算されたもの（元の表の注）。
2015年と2020年は「原数値」のシートを使う（それより前の年と同じく、不詳を補完していない値）。

e-Stat の「ファイル」のダウンロード URL（statInfId）から取る。スクレイピングはしない。
"""

from __future__ import annotations

import io

import openpyxl

from .common import HANSHIN_CITIES, Series, download, make_points, round_value, source_ref

SOURCE_ID = "jp-stat-census"
HYOGO_URL = "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000001086002&fileKind=0"
TABLE_TITLE = "年齢（3区分），男女別人口及び年齢別割合"

# 対象の市区町村（場所コード → 国勢調査の地域コード）。阪神間の市を足すときはここに足す
MUNICIPALITIES = {place: place.removeprefix("JP-") for place in HANSHIN_CITIES}

# 割合の列（0始まり）：総数の 15歳未満・15〜64歳・65歳以上
SHARE_COLUMNS = {
    "child_population_share": (16, "15歳未満", "年少人口（15歳未満）の割合"),
    "working_age_share": (17, "15～64歳", "生産年齢人口（15〜64歳）の割合"),
    "aging_rate": (18, "65歳以上", "高齢化率（65歳以上の人口の割合）"),
}


def _use_sheet(name: str) -> bool:
    # 2015・2020年は原数値と不詳補完値の2つのシートがある。原数値だけを使う
    return "不詳補完値" not in name


def build() -> list[Series]:
    got = download(HYOGO_URL, SOURCE_ID, "da0628.xlsx")
    book = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)
    values: dict[str, dict[str, dict[int, float]]] = {
        place: {key: {} for key in SHARE_COLUMNS} for place in MUNICIPALITIES
    }
    for sheet in book.worksheets:
        if not _use_sheet(sheet.title):
            continue
        rows = list(sheet.iter_rows(values_only=True))
        title = str(rows[1][0] or "")
        if TABLE_TITLE not in title or "兵庫県" not in title:
            raise ValueError(f"シート {sheet.title} が想定した表ではありません: {title}")
        header = next(row for row in rows[:12] if row[4] == "総数" and row[5] == "15歳未満")
        for key, (column, label, _) in SHARE_COLUMNS.items():
            if header[column] != label:
                raise ValueError(f"シート {sheet.title} の {column} 列が「{label}」ではありません")
        for row in rows:
            code = str(row[2]).strip() if row[2] is not None else ""
            for place, wanted in MUNICIPALITIES.items():
                if code != wanted:
                    continue
                year = int(str(row[0]).removesuffix("年"))
                for key, (column, _, _) in SHARE_COLUMNS.items():
                    if year in values[place][key]:
                        raise ValueError(f"{place} の {year}年の行が2つあります")
                    values[place][key][year] = round_value(float(row[column]), 2)

    out: list[Series] = []
    for place, by_key in values.items():
        for key, (_, _, title) in SHARE_COLUMNS.items():
            points, missing = make_points(by_key[key])
            out.append(
                Series(
                    id=f"{place.lower()}.{key}",
                    place=place,
                    title=f"{HANSHIN_CITIES[place]}の{title}",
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
                            "国勢調査 時系列データ 第6表（兵庫県、da0628.xlsx）"
                            f"地域コード {MUNICIPALITIES[place]}",
                        )
                    ],
                    note="国勢調査（各年10月1日現在、5年ごと）。割合は年齢「不詳」を除いて計算した値"
                    "（2015・2020年は不詳を補完していない原数値）。1975年以前の市区町村の値は、"
                    "このファイルにはない。",
                    missing_years=missing,
                )
            )
    return out

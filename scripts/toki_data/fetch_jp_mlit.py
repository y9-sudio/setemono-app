"""国土交通省の Excel ファイルから、住宅地の地価と新設住宅着工戸数を作る。

- 地価公示「全国の平均価格・変動率推移」（001989457.xls）：全国・住宅の平均価格（円/m²、各年1月1日時点）
- 建築着工統計調査 時系列「利用関係別－新設住宅の戸数」（001979030.xls）：総計の戸数（年計）
"""

from __future__ import annotations

import re

import xlrd

from .common import Series, download, era_to_year, make_points, source_ref, to_halfwidth_digits

LAND_SOURCE_ID = "jp-mlit-land-price-public-notice"
LAND_URL = "https://www.mlit.go.jp/totikensangyo/content/001989457.xls"

STARTS_SOURCE_ID = "jp-mlit-housing-starts"
STARTS_URL = "https://www.mlit.go.jp/sogoseisaku/jouhouka/content/001979030.xls"

ERA_PATTERN = re.compile(r"(明治|大正|昭和|平成|令和)(元|\d+)年?")


def _parse_era_label(label: str) -> tuple[str, int] | None:
    match = ERA_PATTERN.fullmatch(to_halfwidth_digits(label).strip())
    if match is None:
        return None
    return match.group(1), 1 if match.group(2) == "元" else int(match.group(2))


def _land_price() -> Series:
    got = download(LAND_URL, LAND_SOURCE_ID, "001989457.xls")
    sheet = xlrd.open_workbook(file_contents=got.body).sheet_by_name("価格・変動率推移表")
    row_index = next(
        r for r in range(sheet.nrows) if str(sheet.cell_value(r, 0)).strip() == "019900012"
    )
    row = [sheet.cell_value(row_index, c) for c in range(sheet.ncols)]
    if row[1] != "全国" or row[2] != "住宅":
        raise ValueError(f"019900012 の行が「全国・住宅」ではありません: {row[:3]}")

    values: dict[int, float] = {}
    for c in range(3, sheet.ncols, 2):
        era = _parse_era_label(str(sheet.cell_value(0, c)))
        if era is None:
            raise ValueError(f"年の見出しを読めません: {sheet.cell_value(0, c)!r}")
        if str(sheet.cell_value(1, c)).strip() != "平均価格":
            raise ValueError(f"{c} 列目が平均価格ではありません")
        if isinstance(row[c], float):
            values[era_to_year(*era)] = row[c]

    points, missing = make_points(values)
    return Series(
        id="jp.residential_land_price",
        place="JP",
        title="住宅地の平均価格（地価公示、全国）",
        unit="円/m²",
        period="calendar_year",
        aggregation="point_in_time",
        reference_date="01-01",
        price_basis={"kind": "nominal"},
        points=points,
        sources=[
            source_ref(
                LAND_SOURCE_ID,
                got,
                "「価格・変動率推移表」シート、コード 019900012（全国・住宅）の平均価格（総地点）",
            )
        ],
        note="各年1月1日時点。平均価格は、地点ごとの1m²あたりの価格の合計を総地点数で割ったもの（百円単位）。資料の変動率は前年から続く地点だけで別に集計したもので、平均価格の変化とは一致しない（資料の留意事項による）。",
        missing_years=missing,
    )


def _housing_starts() -> Series:
    got = download(STARTS_URL, STARTS_SOURCE_ID, "001979030.xls")
    sheet = xlrd.open_workbook(file_contents=got.body).sheet_by_name("年計")
    if not str(sheet.cell_value(3, 1)).replace(" ", "").startswith("総計"):
        raise ValueError("2列目が総計ではありません")
    if str(sheet.cell_value(5, 1)).replace(" ", "") != "戸数" or sheet.cell_value(6, 1) != "戸":
        raise ValueError("2列目が戸数ではありません")

    values: dict[int, float] = {}
    era: str | None = None
    for r in range(7, sheet.nrows):
        label = sheet.cell_value(r, 0)
        if isinstance(label, float):
            year_in_era = int(label)
        else:
            text = to_halfwidth_digits(str(label)).strip()
            if text == "":
                break  # 表の終わり（その下は注記）
            parsed = _parse_era_label(text)
            if parsed is not None:
                era, year_in_era = parsed
            elif text.isdigit():
                year_in_era = int(text)
            else:
                raise ValueError(f"{r} 行目の年を読めません: {label!r}")
        if era is None:
            raise ValueError("元号が先に出てきていません")
        value = sheet.cell_value(r, 1)
        if isinstance(value, float):
            values[era_to_year(era, year_in_era)] = value

    notes = [str(sheet.cell_value(r, 0)) for r in range(sheet.nrows) if "沖縄" in str(sheet.cell_value(r, 0))]
    okinawa = _parse_era_label(re.sub(r"^.*?(昭和\d+年).*$", r"\1", to_halfwidth_digits(notes[0]))) if notes else None
    note = "新設住宅の戸数（総計）。"
    if okinawa is not None:
        note += f"{era_to_year(*okinawa)}年から沖縄県を含む（資料の注記による）。"

    points, missing = make_points(values)
    return Series(
        id="jp.housing_starts",
        place="JP",
        title="新設住宅着工戸数",
        unit="戸",
        period="calendar_year",
        aggregation="annual_flow",
        price_basis={"kind": "not_applicable"},
        points=points,
        sources=[source_ref(STARTS_SOURCE_ID, got, "「年計」シート、利用関係別の総計・戸数")],
        note=note,
        missing_years=missing,
    )


def build() -> list[Series]:
    return [_land_price(), _housing_starts()]

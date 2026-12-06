"""家計調査（総務省統計局）の長期時系列表から、二人以上の世帯の消費支出と世帯人員を作る（P4）。

e-Stat の家計調査 長期時系列表「用途分類：収入及び支出金額・名目増減率・実質増減率（月・四半期・年・年度）
二人以上の世帯（2000年～）」の Excel ファイル（statInfId=000040270657）の「支出金額（年）」シートを使う。
値は1世帯当たり1か月間の平均（円）と、世帯人員の年平均（人）。2000〜2025年。

人生モデル（P4）の生活費の水準に使う。e-Stat のファイルのダウンロード URL から取る。スクレイピングはしない。
"""

from __future__ import annotations

import io
import re
import unicodedata

import openpyxl

from .common import Series, download, make_points, source_ref

SOURCE_ID = "jp-stat-family-income-expenditure-survey"
URL = "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000040270657&fileKind=4"
SHEET = "支出金額（年）"
LOCATOR = "長期時系列表 用途分類 二人以上の世帯（2000年～）、支出金額（年）"


def _label(row: tuple[object, ...]) -> str:
    return "".join(str(cell).strip() for cell in row[6:14] if isinstance(cell, str))


def build() -> list[Series]:
    got = download(URL, SOURCE_ID, "kakei_youto_futari.xlsx")
    book = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)
    rows = [tuple(row) for row in book[SHEET].iter_rows(values_only=True)]

    header = next(
        row for row in rows if sum(1 for c in row if isinstance(c, str) and re.fullmatch(r"\d{4}年", c)) > 10
    )
    year_columns = {
        index: int(cell[:4])
        for index, cell in enumerate(header)
        if isinstance(cell, str) and re.fullmatch(r"\d{4}年", cell)
    }
    title_text = unicodedata.normalize("NFKC", "".join(str(c) for row in rows[:12] for c in row if c))
    for phrase in ("1世帯当たり1か月間の支出", "二人以上の世帯"):
        if phrase not in title_text:
            raise ValueError(f"表の見出しに「{phrase}」が見つかりません")

    def values_of(label: str) -> dict[int, float]:
        row = next(row for row in rows if _label(row) == label)
        values: dict[int, float] = {}
        for index, year in year_columns.items():
            cell = row[index]
            if isinstance(cell, (int, float)) and not isinstance(cell, bool):
                values[year] = float(cell)
        return values

    ref = source_ref(SOURCE_ID, got, LOCATOR)
    consumption_points, consumption_missing = make_points(values_of("消費支出"))
    size_points, size_missing = make_points(values_of("世帯人員(人)"))

    return [
        Series(
            id="jp.household_consumption",
            place="JP",
            title="消費支出（二人以上の世帯、1か月平均）",
            unit="円/月",
            period="calendar_year",
            aggregation="annual_average",
            price_basis={"kind": "nominal"},
            points=consumption_points,
            sources=[ref],
            note="家計調査の二人以上の世帯（農林漁家世帯を含む）の1世帯当たり1か月間の消費支出の年平均。2000年から。",
            missing_years=consumption_missing,
        ),
        Series(
            id="jp.household_size",
            place="JP",
            title="世帯人員（二人以上の世帯）",
            unit="人",
            period="calendar_year",
            aggregation="annual_average",
            price_basis={"kind": "not_applicable"},
            points=size_points,
            sources=[ref],
            note="家計調査の二人以上の世帯の平均の世帯人員。消費支出と同じ表から取る。",
            missing_years=size_missing,
        ),
    ]

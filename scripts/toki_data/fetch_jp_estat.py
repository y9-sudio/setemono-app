"""e-Stat（政府統計の総合窓口）のファイルから、日本の失業率と名目賃金指数を作る。

- 労働力調査 長期時系列データ 表2（総務省統計局）：完全失業率（年平均）
- 毎月勤労統計調査 長期時系列表（厚生労働省）：賃金指数・現金給与総額（事業所規模30人以上、年平均）

どちらも e-Stat の「ファイル」のダウンロード URL（statInfId）から取る。スクレイピングはしない。
"""

from __future__ import annotations

import io
import re

import openpyxl
import xlrd

from .common import Series, download, make_points, source_ref, to_halfwidth_digits

LFS_SOURCE_ID = "jp-stat-labour-force-survey"
LFS_URL = "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000001082681&fileKind=0"

WAGE_SOURCE_ID = "jp-mhlw-monthly-labour-survey"
WAGE_URL = "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000032189721&fileKind=4"


def _number(cell: object) -> float | None:
    """数値のセルを読む。"<4.6>" のような補完推計の印や空白は外す。"-" などは None。"""
    if isinstance(cell, (int, float)) and not isinstance(cell, bool):
        return float(cell)
    if isinstance(cell, str):
        text = cell.strip().strip("<>＜＞").strip()
        if re.fullmatch(r"-?\d+(?:\.\d+)?", text):
            return float(text)
    return None


def _unemployment() -> Series:
    got = download(LFS_URL, LFS_SOURCE_ID, "lt02.xlsx")
    book = openpyxl.load_workbook(io.BytesIO(got.body), data_only=True)
    sheet = book["長期02"]
    rows = list(sheet.iter_rows())
    if "完全失業率" not in str(rows[5][12].value) or "Unemployment rate" not in str(rows[8][12].value):
        raise ValueError("完全失業率の列（13列目）が想定と違います")

    # 資料の印はセルの表示形式に入っている。
    # - 年の「*」：沖縄県を含まない値。1973年は「*」つきの行と、沖縄県を含む行の2行がある
    # - 値の「< >」：東日本大震災の影響による補完推計値（2011年）
    by_year: dict[int, list[tuple[float, bool, bool]]] = {}
    for row in rows[10:]:
        year_cell, rate_cell = row[1], row[12]
        if not isinstance(year_cell.value, int):
            continue
        value = _number(rate_cell.value)
        if value is None:
            continue
        without_okinawa = '"*"' in str(year_cell.number_format)
        supplementary = '"<"' in str(rate_cell.number_format)
        by_year.setdefault(year_cell.value, []).append((value, without_okinawa, supplementary))

    values: dict[int, float] = {}
    without_okinawa: list[int] = []
    supplementary: list[int] = []
    for year, candidates in by_year.items():
        with_okinawa = [c for c in candidates if not c[1]]
        if len(with_okinawa) > 1 or (not with_okinawa and len(candidates) > 1):
            raise ValueError(f"{year} 年の行が想定外に重複しています")
        chosen = with_okinawa[0] if with_okinawa else candidates[0]
        values[year] = chosen[0]
        if chosen[1]:
            without_okinawa.append(year)
        if chosen[2]:
            supplementary.append(year)

    notes = ["「長期02」シートの完全失業率（年平均）。"]
    if len(by_year.get(1973, [])) == 2:
        notes.append("1973年は資料に沖縄県を含まない値と含む値の両方があり、含む値を使った。")
    if without_okinawa:
        notes.append(f"{max(without_okinawa)}年以前は沖縄県を含まない（資料の注記による）。")
    if supplementary:
        years = "・".join(str(y) for y in supplementary)
        notes.append(f"{years}年は東日本大震災の影響による補完推計値（資料の注記による）。")
    notes.append("ベンチマーク人口の基準切り替えに伴う変動がある（資料の注記による）。")

    # この表は1953年から（P11：1960年より前に働き始める主人公のため、表のはじめから使う）
    points, missing = make_points(values, year_from=1953)
    return Series(
        id="jp.unemployment_rate",
        place="JP",
        title="完全失業率",
        unit="%",
        period="calendar_year",
        aggregation="annual_average",
        price_basis={"kind": "not_applicable"},
        points=points,
        sources=[source_ref(LFS_SOURCE_ID, got, "長期時系列表2（就業状態別15歳以上人口）「長期02」シート")],
        note="".join(notes),
        missing_years=missing,
    )


def _nominal_wage_index() -> Series:
    got = download(WAGE_URL, WAGE_SOURCE_ID, "wage_index_total_cash_earnings_30plus.xls")
    sheet = xlrd.open_workbook(file_contents=got.body).sheet_by_name("TL")

    def cell(r: int, c: int) -> str:
        return to_halfwidth_digits(str(sheet.cell_value(r, c)))

    checks = {
        (0, 5): "現金給与総額",
        (1, 5): "30人以上",
        (2, 5): "就業形態計",
        (3, 5): "調査産業計",
        (7, 1): "年平均",
    }
    for (r, c), expected in checks.items():
        if expected not in cell(r, c):
            raise ValueError(f"表の見出し（{r},{c}）が想定と違います: {cell(r, c)}")
    base = re.search(r"(令和|平成)(\d+|元)年平均＝100", cell(5, 4))
    if base is None:
        raise ValueError(f"指数の基準を読めません: {cell(5, 4)}")
    era_year = 1 if base.group(2) == "元" else int(base.group(2))
    base_year = {"令和": 2018, "平成": 1988}[base.group(1)] + era_year

    values: dict[int, float] = {}
    for r in range(9, sheet.nrows):
        year = sheet.cell_value(r, 0)
        if not isinstance(year, float):
            break  # 指数のかたまりが終わった（その下は前年比）
        value = _number(sheet.cell_value(r, 1))
        if value is not None:
            values[int(year)] = value

    points, missing = make_points(values)
    return Series(
        id="jp.nominal_wage_index",
        place="JP",
        title="名目賃金指数（現金給与総額）",
        unit="指数",
        period="calendar_year",
        aggregation="annual_average",
        price_basis={"kind": "nominal"},
        index_base={"period": str(base_year), "value": 100},
        points=points,
        sources=[
            source_ref(
                WAGE_SOURCE_ID,
                got,
                "賃金指数 現金給与総額（事業所規模30人以上、就業形態計、調査産業計）「TL」シートの年平均",
            )
        ],
        note="事業所規模30人以上。",
        missing_years=missing,
    )


def build() -> list[Series]:
    return [_unemployment(), _nominal_wage_index()]

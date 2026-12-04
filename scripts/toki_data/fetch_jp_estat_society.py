"""e-Stat のファイルから、日本の社会の指標を作る（P2：波及ルールの検証用）。

- 大学・短期大学への進学率：学校基本調査（文部科学省）の年次統計「進学率（昭和23年～）」
- 一人暮らし世帯（単独世帯）の割合：国勢調査（総務省統計局）。1960〜1990年は平成17年国勢調査の
  時系列表（第55表）、1995〜2020年は国勢調査 時系列データ（世帯の家族類型3、新分類区分）

どちらも e-Stat の「ファイル」のダウンロード URL（statInfId）から取る。スクレイピングはしない。
"""

from __future__ import annotations

import io

import openpyxl
import xlrd

from .common import Series, download, make_points, round_value, source_ref

SCHOOL_SOURCE_ID = "jp-mext-school-basic-survey"
SCHOOL_URL = "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000031852304&fileKind=0"

CENSUS_SOURCE_ID = "jp-stat-census"
CENSUS_OLD_URL = "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000007375734&fileKind=0"
CENSUS_NEW_URL = "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000012671093&fileKind=0"

ENROLLMENT_HEADER = "大学(学部)・短期大学(本科)への進学率(過年度高卒者等を含む)"


def _university_enrollment() -> Series:
    got = download(SCHOOL_URL, SCHOOL_SOURCE_ID, "nen004.xlsx")
    sheet = openpyxl.load_workbook(io.BytesIO(got.body), data_only=True).worksheets[0]
    rows = list(sheet.iter_rows(values_only=True))
    # 見出しは3段（2〜4行目）。「計・計」の列を探す
    column = next(
        j
        for j, header in enumerate(rows[2])
        if header == ENROLLMENT_HEADER and rows[3][j] == "計" and rows[4][j] == "計"
    )
    values: dict[int, float] = {}
    for row in rows[5:]:
        # 西暦の列は数値と文字列が混ざっている。値の「…」は数値がない年
        year, value = str(row[1]).strip().removesuffix(".0"), row[column]
        if not (year.isdigit() and len(year) == 4):
            continue
        if isinstance(value, str) and value.replace(".", "", 1).isdigit():
            value = float(value)
        if isinstance(value, (int, float)):
            values[int(year)] = round_value(float(value), 1)
    points, missing = make_points(values)
    return Series(
        id="jp.university_enrollment_rate",
        place="JP",
        title="大学・短期大学への進学率",
        unit="%",
        period="fiscal_year",
        aggregation="point_in_time",
        reference_date="05-01",
        price_basis={"kind": "not_applicable"},
        points=points,
        sources=[
            source_ref(SCHOOL_SOURCE_ID, got, f"年次統計 総括表4「進学率（昭和23年～）」の「{ENROLLMENT_HEADER} 計」")
        ],
        note="大学学部・短期大学本科の入学者数（浪人などで高校を前年以前に卒業した人を含む）を、3年前の中学校等の卒業者数で割った率（学校基本調査の注による）。学校基本調査は毎年5月1日現在の調査。2025年12月に文部科学省が分母の算出方法を修正しており、修正後の値を使う。",
        missing_years=missing,
    )


def _one_person_households() -> Series:
    old = download(CENSUS_OLD_URL, CENSUS_SOURCE_ID, "05055_family_type_1960-2005.xls")
    new = download(CENSUS_NEW_URL, CENSUS_SOURCE_ID, "se0303a_family_type_share_1995-2020.xlsx")

    # 旧分類（第55表）：見出しの西暦の行と、「単独世帯」の割合（一般世帯の総数＝100）の行を読む
    sheet = xlrd.open_workbook(file_contents=old.body).sheet_by_index(0)
    year_row = next(
        i for i in range(sheet.nrows) if sheet.cell_value(i, 10) == 1960.0
    )
    share_column = [
        j for j in range(sheet.ncols) if sheet.cell_value(year_row, j) == 1960.0
    ][1]  # 2つ目の 1960 は「世帯の家族類型別割合」の列
    one_person_row = next(
        i
        for i in range(year_row, sheet.nrows)
        if "単独世帯" in "".join(str(sheet.cell_value(i, j)) for j in range(2, 10))
    )
    old_values: dict[int, float] = {}
    for offset in range(9):
        year = int(sheet.cell_value(year_row, share_column + offset))
        old_values[year] = float(sheet.cell_value(one_person_row, share_column + offset))

    # 新分類（時系列データ 世帯の家族類型3 その3 世帯数割合）：全国の行の「単独世帯」の列
    book = openpyxl.load_workbook(io.BytesIO(new.body), data_only=True).worksheets[0]
    rows = list(book.iter_rows(values_only=True))
    header = next(i for i, row in enumerate(rows) if row[0] == "年次（西暦）")
    column = rows[header].index("単独世帯")
    new_values: dict[int, float] = {}
    for row in rows[header + 1 :]:
        if row[2] == "00000_全国" and isinstance(row[column], (int, float)):
            new_values[int(str(row[0]).rstrip("年"))] = round_value(float(row[column]), 1)

    # 重なる年（1995・2000・2005年）は旧・新で同じ値であることを確かめてから、1995年以降は新分類を使う
    for year in sorted(set(old_values) & set(new_values)):
        if abs(old_values[year] - new_values[year]) > 0.1:
            raise ValueError(f"単独世帯の割合が旧・新の表で違います: {year}")
    values = {year: value for year, value in old_values.items() if year < 1995} | new_values
    points, missing = make_points(values)
    return Series(
        id="jp.one_person_household_share",
        place="JP",
        title="一人暮らし世帯（単独世帯）の割合",
        unit="%（一般世帯に占める割合）",
        period="calendar_year",
        aggregation="point_in_time",
        reference_date="10-01",
        price_basis={"kind": "not_applicable"},
        points=points,
        sources=[
            source_ref(CENSUS_SOURCE_ID, old, "平成17年国勢調査 最終報告書「日本の人口」第55表 世帯の家族類型別割合の「C 単独世帯」（1960〜1990年）"),
            source_ref(CENSUS_SOURCE_ID, new, "国勢調査 時系列データ 世帯の家族類型3 その3 世帯数割合 全国の「単独世帯」（1995〜2020年）"),
        ],
        note="5年ごとの国勢調査（10月1日現在）。1965年は表にない。1960年は1%抽出集計で沖縄県を除く（第55表の注による）。1995〜2005年は旧・新の表で値が一致することを確かめている。",
        missing_years=missing,
    )


def build() -> list[Series]:
    return [_university_enrollment(), _one_person_households()]

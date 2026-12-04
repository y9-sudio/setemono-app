"""米国教育統計センター（NCES）の Digest of Education Statistics から、アメリカの大学進学率を作る
（P2：波及ルールの検証用）。

Table 302.10（Recent high school completers and their enrollment in college）の Excel 版を使う。
版（d25 など）ごとに URL が変わるので、新しい版に切り替えるときは EDITION を書き換える。
"""

from __future__ import annotations

import io

import openpyxl

from .common import Series, download, make_points, round_value, source_ref

SOURCE_ID = "us-nces-digest"
EDITION = "d25"
URL = f"https://nces.ed.gov/programs/digest/{EDITION}/tables/xls/tabn302.10.xlsx"


def build() -> list[Series]:
    got = download(URL, SOURCE_ID, f"{EDITION}_tabn302.10.xlsx")
    sheet = openpyxl.load_workbook(io.BytesIO(got.body), data_only=True).worksheets[0]
    rows = list(sheet.iter_rows(values_only=True))
    # 見出し：3行目に「Percent of recent high school completers…」、4・5行目に Total / Total
    column = next(
        j
        for j, header in enumerate(rows[2])
        if isinstance(header, str) and header.startswith("Percent of recent high school")
    )
    if rows[3][column] != "Total" or rows[4][column] != "Total":
        raise ValueError("Table 302.10 の見出しが想定と違います")
    values: dict[int, float] = {}
    for row in rows[6:]:
        label, value = str(row[0] or "").strip(), row[column]
        if not (label.isdigit() and len(label) == 4):
            continue
        if isinstance(value, (int, float)):
            values[int(label)] = round_value(float(value), 1)
        elif isinstance(value, str) and value.replace(".", "", 1).isdigit():
            values[int(label)] = round_value(float(value), 1)
    points, missing = make_points(values)
    return [
        Series(
            id="us.college_enrollment_rate",
            place="US",
            title="大学進学率（高校を卒業した年の秋に大学に在籍する人の割合）",
            unit="%",
            period="calendar_year",
            aggregation="point_in_time",
            reference_date="10-01",
            price_basis={"kind": "not_applicable"},
            points=points,
            sources=[source_ref(SOURCE_ID, got, f"Digest of Education Statistics {EDITION.replace('d', '20')} Table 302.10 の列5（Percent … enrolled in college, Total）")],
            note="その年の前12か月に高校を卒業（GED を含む）した16〜24歳のうち、10月に2年制・4年制の大学に在籍している人の割合。国勢調査局の Current Population Survey（10月）による標本調査の推計値。日本の進学率（3年前の中学校卒業者に対する入学者の割合）とは分母が違う。基準日 10-01 は10月の調査を表すための便宜上の値。",
            missing_years=missing,
        )
    ]

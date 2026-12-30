"""令和2年（2020年）産業連関表から、需要ごとに生まれた付加価値の表を作る（P21）。

「最終需要項目別粗付加価値誘発額（ひな型分類＝13部門）」は、輸出や国内の消費などの需要が、直接と間接の取引を
通して、どの産業にどれだけの付加価値を生んだかを、政府が計算した表。輸出の落ち込みが、製造業とほかの産業に
どれだけ違う強さで届くかを求めるのに使う。ここには表の値をそのまま書き、比は計算しない（比はエンジンで計算する）。

e-Stat のファイルのダウンロード URL から取る。スクレイピングはしない。
"""

from __future__ import annotations

import io
from typing import Any

import openpyxl

from .common import download, round_value, source_ref

SOURCE_ID = "jp-mic-input-output-table"
STAT_ID = "000040187049"
URL = f"https://www.e-stat.go.jp/stat-search/file-download?statInfId={STAT_ID}&fileKind=0"
YEAR = 2020

INDUSTRIES = {
    "01": ("agriculture", "農林漁業"),
    "02": ("mining", "鉱業"),
    "03": ("manufacturing", "製造業"),
    "04": ("construction", "建設"),
    "05": ("utilities", "電気・ガス・水道"),
    "06": ("commerce", "商業"),
    "07": ("finance", "金融・保険"),
    "08": ("real_estate", "不動産"),
    "09": ("transport", "運輸・郵便"),
    "10": ("information", "情報通信"),
    "11": ("public_administration", "公務"),
    "12": ("services", "サービス"),
    "13": ("unclassified", "分類不明"),
}
DEMANDS = {"輸出計": ("exports", "輸出"), "合計": ("all", "すべての需要")}

Row = tuple[Any, ...]


def parse(rows: list[Row]) -> list[dict[str, Any]]:
    """シートの行 → 産業 × 需要（輸出・すべて）の値。産業の合計が、表の合計の行と合うことを確かめる。"""
    head = "".join(str(cell) for row in rows[:4] for cell in row if cell is not None).replace(" ", "")
    for phrase in ("令和２年(2020年)産業連関表", "最終需要項目別粗付加価値誘発額", "10億円"):
        if phrase not in head:
            raise ValueError(f"表の見出しに「{phrase}」が見つかりません")
    header = next(row for row in rows if "輸出計" in row)
    columns = {DEMANDS[label][0]: header.index(label) for label in DEMANDS}
    found: dict[str, Row] = {}
    total: Row | None = None
    for row in rows:
        cells = [str(cell).strip() for cell in row[:4] if cell is not None]
        code = next((cell for cell in cells if cell in INDUSTRIES), None)
        if code is not None and INDUSTRIES[code][1] in cells:
            found[code] = row
        elif found and "合計" in cells:
            total = row
    if set(found) != set(INDUSTRIES) or total is None:
        raise ValueError(f"産業の行がそろっていません: {sorted(found)}")
    for demand, column in columns.items():
        if abs(sum(float(row[column]) for row in found.values()) - float(total[column])) > 1:
            raise ValueError(f"{demand} の産業の合計が、表の合計と合いません")
    return [
        {
            "dims": {"industry": INDUSTRIES[code][0], "demand": demand},
            "value": round_value(float(row[column]), 1),
        }
        for code, row in found.items()
        for demand, column in columns.items()
    ]


def build_tables() -> list[dict[str, Any]]:
    got = download(URL, SOURCE_ID, f"io2020_value_added_by_demand_13_{STAT_ID}.xlsx")
    book = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)
    rows = parse([tuple(row) for row in book.worksheets[0].iter_rows(values_only=True)])
    return [
        {
            "id": "jp.value_added_by_industry_and_demand",
            "place": "JP",
            "title": "産業別の、輸出とすべての需要が生んだ付加価値（産業連関表）",
            "unit": "10億円",
            "year": YEAR,
            "kind": "fact",
            "dimensions": {
                "industry": {"title": "産業", "values": {key: title for key, title in INDUSTRIES.values()}},
                "demand": {"title": "需要", "values": {key: title for key, title in DEMANDS.values()}},
            },
            "rows": rows,
            "sources": [
                source_ref(
                    SOURCE_ID,
                    got,
                    f"令和2年（2020年）産業連関表 最終需要項目別粗付加価値誘発額（ひな型分類表、statInfId={STAT_ID}）",
                )
            ],
            "note": (
                "直接の輸出だけでなく、部品や運送などの取引を通して間接に生まれた分も含む。2020年は新型コロナウイルス"
                "感染症の年で、輸出がふだんより少ない。輸出には、サービスの輸出も含む。"
            ),
        }
    ]

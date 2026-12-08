"""総務省「全国地方公共団体コード」の一覧から、市区町村コード（5桁）→ 名前を作る（P5）。

一覧の Excel（R6.1.1 現在）には、団体の一覧のシートと、政令指定都市の区のシートがある。
団体コードは6桁（最後の1桁は検査数字）なので、前の5桁を国土数値情報などの行政区域コードと合わせる。
"""

from __future__ import annotations

import io
from dataclasses import dataclass

import openpyxl

from .common import Downloaded, download

SOURCE_ID = "jp-mic-local-government-codes"
URL = "https://www.soumu.go.jp/main_content/000925835.xlsx"
SHEETS = ("R6.1.1現在の団体", "R6.1.1政令指定都市")


@dataclass(frozen=True)
class Municipality:
    code: str  # 5桁
    prefecture: str
    name: str


def load() -> tuple[dict[str, Municipality], Downloaded]:
    got = download(URL, SOURCE_ID, "000925835.xlsx")
    book = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)
    out: dict[str, Municipality] = {}
    for sheet_name in SHEETS:
        if sheet_name not in book.sheetnames:
            raise ValueError(f"シート {sheet_name} がありません: {book.sheetnames}")
        rows = book[sheet_name].iter_rows(values_only=True)
        header = next(rows)
        if str(header[0]) != "団体コード" or not str(header[2]).startswith("市区町村名"):
            raise ValueError(f"{sheet_name} の見出しが想定と違います: {header[:3]}")
        for row in rows:
            code6, prefecture, name = row[0], row[1], row[2]
            if code6 is None or name is None:
                continue  # 都道府県の行
            code6 = str(code6).strip()
            if len(code6) != 6 or not code6.isdigit():
                raise ValueError(f"団体コードの形が違います: {code6!r}")
            out[code6[:5]] = Municipality(code6[:5], str(prefecture).strip(), str(name).strip())
    if len(out) < 1700:
        raise ValueError(f"市区町村の数が少なすぎます: {len(out)}")
    return out, got

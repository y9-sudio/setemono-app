"""e-Stat のファイルの URL と、Excel の表を読む共通の関数（どの取得スクリプトからも使えるように、ほかに依存しない）。"""

from __future__ import annotations

import io
from typing import Any

import openpyxl
import xlrd

from . import documents

ESTAT = "https://www.e-stat.go.jp/stat-search/file-download?statInfId={}&fileKind={}"


def _text(cell: object) -> str:
    return "" if cell is None else documents.normalize(str(cell))


def _sheet_rows(body: bytes, sheet: str | None = None) -> list[list[Any]]:
    """Excel（xls・xlsx）のシート（指定がなければ最初）の行。"""
    if body.startswith(b"PK"):
        book = openpyxl.load_workbook(io.BytesIO(body), read_only=True, data_only=True)
        found = book[sheet] if sheet is not None else book.worksheets[0]
        return [list(row) for row in found.iter_rows(values_only=True)]
    old_book = xlrd.open_workbook(file_contents=body)
    old = old_book.sheet_by_name(sheet) if sheet is not None else old_book.sheet_by_index(0)
    return [old.row_values(r) for r in range(old.nrows)]

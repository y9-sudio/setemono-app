"""出典の文書（HTML・Excel・PDF）を取得し、根拠の言葉が本文にあることを確かめる共通部品（開発時のみ）。

事実カード（scripts/build_event_cards.py）と年度別の制度（scripts/build_institutions.py）で使う。
本文と根拠の言葉は、空白を取り除き NFKC でそろえてから比べる（表のセルや PDF では字の間に空白が
入っていたり、互換漢字（例：U+FA10 の「塚」）や全角数字が使われていたりするため）。

PDF は、閲覧用のパスワードがなく、文字の抽出（コピー）が許可されているものだけを読む
（編集を禁止するための暗号化はかかっていてもよい。復号には cryptography を使う）。
"""

from __future__ import annotations

import hashlib
import html
import io
import re
import unicodedata
from dataclasses import dataclass

import openpyxl
import pypdf

from . import common


@dataclass(frozen=True)
class Evidence:
    source_id: str
    url: str
    locator: str
    # ページの本文にこの言葉がすべてあることを確かめる（空白を除いて比べる）
    must_contain: tuple[str, ...]
    # Excel のときは、このシートの中だけを探す
    sheet: str | None = None


def _decode(body: bytes) -> str:
    for encoding in ("utf-8", "cp932", "euc_jp"):
        try:
            return body.decode(encoding)
        except UnicodeDecodeError:
            continue
    raise ValueError("ページの文字コードを判定できません")


def normalize(text: str) -> str:
    """空白を除き、互換漢字や全角英数字を NFKC でそろえる。"""
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", text))


def html_text(body: bytes) -> str:
    text = _decode(body)
    text = re.sub(r"<(script|style)\b.*?</\1>", "", text, flags=re.S | re.I)
    # HTML のコメント（<!-- ... -->）の中は画面に出ないので、根拠に使わない
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    # 画像の代替テキスト（alt）は画面の文字として読める（計算式を画像で示すページがある）
    text = re.sub(r'<img\b[^>]*?\balt="([^"]*)"[^>]*>', r"\n\1\n", text, flags=re.I)
    text = re.sub(r"<(br|/p|/tr|/li|/h\d|/div|/td|/th)\b[^>]*>", "\n", text, flags=re.I)
    return html.unescape(re.sub(r"<[^>]+>", "", text))


def xlsx_text(body: bytes, sheet: str | None) -> str:
    book = openpyxl.load_workbook(io.BytesIO(body), read_only=True, data_only=True)
    sheets = [book[sheet]] if sheet is not None else book.worksheets
    cells = (
        cell
        for ws in sheets
        for row in ws.iter_rows(values_only=True)
        for cell in row
        if isinstance(cell, str)
    )
    return "\n".join(cells)


# PDF の権限フラグ（ISO 32000-1 表22）：ビット5 が「内容の抽出（コピー）」
_PDF_EXTRACT_BIT = 1 << 4


def pdf_text(body: bytes) -> str:
    reader = pypdf.PdfReader(io.BytesIO(body))
    if reader.is_encrypted:
        if reader.decrypt("") == 0:
            raise ValueError("閲覧にパスワードが必要な PDF は出典に使わない")
        permissions = int(reader.trailer["/Encrypt"].get_object()["/P"])
        if not permissions & _PDF_EXTRACT_BIT:
            raise ValueError("文字の抽出が許可されていない PDF は出典に使わない")
    return "\n".join(page.extract_text() or "" for page in reader.pages)


def document_text(body: bytes, url: str, sheet: str | None = None) -> str:
    """出典の本文（文字だけ）を取り出す。形式はファイルの中身で見分ける。"""
    if body.startswith(b"%PDF"):
        return pdf_text(body)
    if body.startswith(b"PK") and url.lower().endswith(".xlsx"):
        return xlsx_text(body, sheet)
    return html_text(body)


def _extension(url: str) -> str:
    for ext in (".pdf", ".xlsx"):
        if url.lower().endswith(ext):
            return ext
    return ".html"


def fetch(evidence: Evidence) -> tuple[common.Downloaded, str]:
    """出典を取得して（保存済みならそれを使い）、本文の文字を返す。ページごとに別のファイル名で保存する。"""
    filename = hashlib.sha1(evidence.url.encode()).hexdigest()[:12] + _extension(evidence.url)
    got = common.download(evidence.url, evidence.source_id, filename)
    return got, document_text(got.body, evidence.url, evidence.sheet)


def verify(evidence: Evidence, known_sources: set[str], label: str) -> dict[str, str]:
    """根拠の言葉がすべて本文にあることを確かめ、出典の参照（SourceRef）を返す。なければ止まる。"""
    if evidence.source_id not in known_sources:
        raise SystemExit(f"{label}: 出典台帳にない出典IDです: {evidence.source_id}")
    got, text = fetch(evidence)
    body = normalize(text)
    for phrase in evidence.must_contain:
        if normalize(phrase) not in body:
            raise SystemExit(f"{label}: {evidence.url} に「{phrase}」が見つかりません")
    return {
        "sourceId": evidence.source_id,
        "accessedOn": got.retrieved_on,
        "locator": f"{evidence.locator}（{evidence.url}）",
    }

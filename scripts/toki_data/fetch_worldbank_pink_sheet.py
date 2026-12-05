"""世界銀行の商品価格データ（Pink Sheet）から、原油価格の年平均を作る（P2：マクロモデルの外生の入力）。

- 使う系列：年次ファイル CMO-Historical-Data-Annual.xlsx のシート「Annual Prices (Nominal)」の
  「Crude oil, average」（Brent・Dubai・WTI のスポット価格の単純平均、ドル/バレル、名目）。
  説明シート（Description）では、この平均の出典は World Bank 自身。
- ファイルの URL は更新のたびに変わる。取得できなくなったら
  https://www.worldbank.org/en/research/commodity-markets の「Annual prices」のリンクを見て ANNUAL_URL と
  MONTHLY_URL を書き換える（ページを機械的に読んでリンクを探すことはしない）。
- 2026-12 版のファイルには、作業用らしいシート（比較の報告など）が混ざっている。そのため、年次の値を
  月次ファイル CMO-Historical-Data-Monthly.xlsx の12か月平均と突き合わせ、ずれが 0.1 ドルを超える年が
  あれば止まる（年次の値は小数第1位までなので、丸めの差は 0.05 程度まで）。
"""

from __future__ import annotations

import io
from collections import defaultdict

import openpyxl

from .common import Series, download, make_points, source_ref

SOURCE_ID = "worldbank-pink-sheet"
_BASE = "https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related"
ANNUAL_URL = f"{_BASE}/CMO-Historical-Data-Annual.xlsx"
MONTHLY_URL = f"{_BASE}/CMO-Historical-Data-Monthly.xlsx"

COLUMN = "Crude oil, average"
UNIT_LABEL = "($/bbl)"
# 年次と月次の平均のずれの上限（ドル/バレル）
MAX_GAP = 0.1


def _check_xlsx(body: bytes) -> None:
    if not body.startswith(b"PK"):
        raise ValueError("xlsx（zip）ではない応答です。URL が変わっていないか確かめてください")


def _column_values(body: bytes, sheet: str, monthly: bool) -> dict[str, float]:
    """シートから COLUMN 列の値を {期間: 値} で返す。期間は年次なら "1960"、月次なら "1960M01"。"""
    workbook = openpyxl.load_workbook(io.BytesIO(body), read_only=True, data_only=True)
    if sheet not in workbook.sheetnames:
        raise ValueError(f"シート {sheet!r} がありません: {workbook.sheetnames}")
    column: int | None = None
    unit_checked = False
    values: dict[str, float] = {}
    for row in workbook[sheet].iter_rows(values_only=True):
        if column is None:
            if COLUMN in row:
                column = row.index(COLUMN)
            continue
        if not unit_checked:
            if row[column] != UNIT_LABEL:
                raise ValueError(f"{COLUMN} の単位が {UNIT_LABEL} ではありません: {row[column]!r}")
            unit_checked = True
            continue
        label, value = row[0], row[column]
        if monthly:
            if not (isinstance(label, str) and len(label) == 7 and label[4] == "M"):
                continue
            key = label
        else:
            if not isinstance(label, int):
                continue
            key = str(label)
        if isinstance(value, (int, float)):
            values[key] = float(value)
    if column is None:
        raise ValueError(f"{sheet} に列 {COLUMN!r} がありません")
    return values


def build() -> list[Series]:
    annual_got = download(ANNUAL_URL, SOURCE_ID, "CMO-Historical-Data-Annual.xlsx", validate=_check_xlsx)
    monthly_got = download(
        MONTHLY_URL, SOURCE_ID, "CMO-Historical-Data-Monthly.xlsx", validate=_check_xlsx
    )
    annual = {int(year): value for year, value in _column_values(
        annual_got.body, "Annual Prices (Nominal)", monthly=False
    ).items()}

    months: dict[int, list[float]] = defaultdict(list)
    for period, value in _column_values(monthly_got.body, "Monthly Prices", monthly=True).items():
        months[int(period[:4])].append(value)
    for year, value in sorted(annual.items()):
        if len(months.get(year, [])) != 12:
            continue
        average = sum(months[year]) / 12
        if abs(average - value) > MAX_GAP:
            raise ValueError(
                f"{year} 年：年次の値 {value} と月次の平均 {average:.2f} が {MAX_GAP} ドル以上ずれています"
            )

    points, missing = make_points(annual)
    return [
        Series(
            id="world.crude_oil_price",
            place="WORLD",
            title="原油価格（Brent・Dubai・WTI の平均）",
            unit="ドル/バレル",
            period="calendar_year",
            aggregation="annual_average",
            price_basis={"kind": "nominal"},
            points=points,
            sources=[
                source_ref(
                    SOURCE_ID,
                    annual_got,
                    "CMO-Historical-Data-Annual.xlsx のシート Annual Prices (Nominal)、列 Crude oil, average",
                )
            ],
            note=(
                "Brent・Dubai・WTI のスポット価格の単純平均（世界銀行の計算）。年次ファイルの値を、"
                "月次ファイルの12か月平均と突き合わせて確かめた（ずれは 0.1 ドル以内）。"
            ),
            missing_years=missing,
        )
    ]

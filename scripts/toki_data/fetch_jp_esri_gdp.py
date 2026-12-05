"""内閣府（経済社会総合研究所）の国民経済計算から、日本の実質GDP（暦年）を 1960〜2025年でつくる。

1960年から今までを1本で載せた公式の系列はないので、基準の違う3つの系列を、前年からの伸び率でつなぐ
（2026-12-05 承認）。水準（円の額）は基準ごとに違うので、水準ではつながない。

| 使う年の伸び率 | 系列 | ファイル |
| --- | --- | --- |
| 1961〜1980年 | 1998年度国民経済計算（1990年基準・68SNA）、1955〜1998年 | 55fcm1r.xls（シート「実数」の「5. 国内総支出」） |
| 1981〜1994年 | 2015年（平成27年）基準 支出側GDP系列 簡易遡及、1980〜1994年 | gaku-jcy_2780.csv（実質暦年） |
| 1995〜2025年 | 四半期別GDP速報（2020年基準・2008SNA）、1994年〜 | gaku-jcy2631.csv（実質暦年） |

- 出力の水準は、いちばん新しい系列（2020暦年連鎖価格、10億円）にそろえる。1994年より前の年は、
  1994年の値から伸び率で逆にたどって求める。
- 簡易遡及は内閣府が「参考系列」としているもの。つなぎ目の年（1980年→1981年、1994年→1995年）の
  伸び率は、それぞれ後ろの系列の値を使う。
- 速報のファイルの URL は公表のたびに変わる。取れなくなったら
  https://www.esri.cao.go.jp/jp/sna/data/data_list/sokuhou/files/files_sokuhou.html の最新の
  「統計表一覧」の「実質暦年」（実額）のリンクを見て QE_URL を書き換える。
"""

from __future__ import annotations

import csv
import io
import math

import xlrd

from .common import Series, download, make_points, round_value, source_ref

QE_SOURCE = "jp-esri-sna-quarterly"
RETRO_SOURCE = "jp-esri-sna-2015-retroactive"
OLD_SOURCE = "jp-esri-sna-1998-68sna"

QE_URL = (
    "https://www.esri.cao.go.jp/jp/sna/data/data_list/sokuhou/files/2026/qe263/tables/gaku-jcy2631.csv"
)
RETRO_URL = (
    "https://www.esri.cao.go.jp/jp/sna/data/data_list/h27_retroactive/tables/gaku-jcy_2780.csv"
)
OLD_URL = "https://www.esri.cao.go.jp/jp/sna/data/data_list/kakuhou/files/h10/tables/55fcm1r.xls"

# 伸び率をどの系列から取るか（その年の伸び率 = その年 ÷ 前の年）
OLD_LAST_GROWTH_YEAR = 1980
RETRO_LAST_GROWTH_YEAR = 1994


def _csv_gdp(body: bytes, unit_label: str) -> dict[int, float]:
    """内閣府の「実質暦年」CSV（Shift_JIS）から、国内総生産（支出側）の列を読む。"""
    text = body.decode("cp932")
    if "実質暦年" not in text or unit_label not in text:
        raise ValueError(f"想定した表（実質暦年、{unit_label}）ではありません")
    values: dict[int, float] = {}
    for row in csv.reader(io.StringIO(text)):
        if not row or not row[0].endswith("/1-12."):
            continue
        year = int(row[0].split("/")[0])
        values[year] = float(row[1].replace(",", ""))
    if not values:
        raise ValueError("暦年の行がありません")
    return values


def _xls_gdp(body: bytes) -> dict[int, float]:
    """68SNA の xls（シート「実数」）から、「5. 国内総支出」の行を読む。"""
    book = xlrd.open_workbook(file_contents=body, encoding_override="cp932")
    sheet = book.sheet_by_name("実数")
    title = str(sheet.cell_value(0, 0))
    unit = str(sheet.cell_value(3, 0))
    if "国内総支出（実質）" not in title or "平成２暦年基準" not in unit:
        raise ValueError(f"想定した表ではありません: {title} / {unit}")
    years_row: list[object] | None = None
    gdp_row: list[object] | None = None
    for r in range(sheet.nrows):
        row = sheet.row_values(r)
        label = str(row[0]).replace(" ", "").replace("　", "")
        if years_row is None and row[1:3] == [1955.0, 1956.0]:
            years_row = row
        if label == "5.国内総支出":
            gdp_row = row
    if years_row is None or gdp_row is None:
        raise ValueError("年の行か「5. 国内総支出」の行が見つかりません")
    return {
        int(year): float(value)  # type: ignore[arg-type]
        for year, value in zip(years_row[1:], gdp_row[1:], strict=True)
        if isinstance(year, float) and isinstance(value, float)
    }


def _growth(values: dict[int, float], year: int) -> float:
    if year not in values or year - 1 not in values:
        raise ValueError(f"{year - 1}〜{year}年の値がそろっていません")
    return values[year] / values[year - 1]


def build() -> list[Series]:
    qe_got = download(QE_URL, QE_SOURCE, "gaku-jcy.csv")
    retro_got = download(RETRO_URL, RETRO_SOURCE, "gaku-jcy_2780.csv")
    old_got = download(OLD_URL, OLD_SOURCE, "55fcm1r.xls")
    qe = _csv_gdp(qe_got.body, "2020暦年連鎖価格")
    retro = _csv_gdp(retro_got.body, "2015暦年連鎖価格")
    old = _xls_gdp(old_got.body)

    anchor_year = min(qe)
    if anchor_year != RETRO_LAST_GROWTH_YEAR:
        raise ValueError(f"速報の系列が {RETRO_LAST_GROWTH_YEAR} 年から始まっていません（{anchor_year} 年から）")

    # 1994年以降は速報の値そのもの。それより前は伸び率で逆にたどる
    levels: dict[int, float] = dict(qe)
    for year in range(anchor_year, 1960, -1):
        source = retro if year > OLD_LAST_GROWTH_YEAR else old
        levels[year - 1] = levels[year] / _growth(source, year)

    rounded = {year: round_value(value, 1) for year, value in levels.items()}
    for year, value in rounded.items():
        if not math.isfinite(value) or value <= 0:
            raise ValueError(f"{year} 年の値が正しくありません: {value}")
    points, missing = make_points(rounded)
    return [
        Series(
            id="jp.real_gdp",
            place="JP",
            title="実質GDP",
            unit="10億円",
            period="calendar_year",
            aggregation="annual_flow",
            price_basis={"kind": "real", "baseYear": 2020},
            points=points,
            sources=[
                source_ref(QE_SOURCE, qe_got, "実質暦年（gaku-jcy）の国内総生産（支出側）。1994年〜"),
                source_ref(
                    RETRO_SOURCE, retro_got, "gaku-jcy_2780.csv の国内総生産（支出側）。1981〜1994年の伸び率"
                ),
                source_ref(
                    OLD_SOURCE, old_got, "55fcm1r.xls シート「実数」の「5. 国内総支出」。1961〜1980年の伸び率"
                ),
            ],
            note=(
                "2020暦年連鎖価格（10億円）。1994年以降は四半期別GDP速報の値。1993年以前は、1981〜1994年を"
                "2015年基準の簡易遡及（内閣府の参考系列）、1961〜1980年を1990年基準・68SNA の前年比で"
                "1994年の値から逆にたどった値（基準の違う系列を伸び率でつないだもの）。"
            ),
            missing_years=missing,
        )
    ]

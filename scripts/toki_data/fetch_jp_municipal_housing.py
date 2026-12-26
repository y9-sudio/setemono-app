"""市区町村の住宅の建て方（国勢調査）と、震災の住宅の被害を作る（第2段階：街並みビュー）。

- 住宅の建て方別の主世帯数：国勢調査の2000〜2025年（5年ごと）。e-Stat の「ファイル」のダウンロード URL
  から取る（スクレイピングはしない）。年によって表の形が違うので、年ごとに読み方を分けている。
  2005年は市区町村の表がファイルになっていないため、小地域集計の市の合計の行を使う。この表は
  「主世帯」（間借りと住宅以外の世帯を除く）だけなので、ほかの年も「主世帯」の行にそろえる。
  2020・2025年は不詳を補完していない「原数値」。
  1980〜1995年の表は e-Stat のデータベースだけにあり、API キー（利用登録）が要るので入れていない
  （data/TODO.md）。
- 震災の住宅の被害：出来事カード jp-28214-1995-earthquake-damage と同じ、内閣府の災害対応資料集の表。
"""

from __future__ import annotations

import csv
import io
import json
from collections.abc import Callable

import openpyxl
import xlrd

from . import documents
from .common import SOURCES_JSON, Downloaded, Series, download, make_points, source_ref

CENSUS = "jp-stat-census"
CODE = "28214"
PLACE = f"JP-{CODE}"
PREFIX = f"jp-{CODE}"
CITY = "宝塚市"

# 建て方の区分（15階建以上は2000・2005年の表にないので「11階建以上」にまとめる）
TYPES = {
    "detached": "一戸建",
    "row": "長屋建",
    "apartment_1_2f": "共同住宅（1・2階建）",
    "apartment_3_5f": "共同住宅（3〜5階建）",
    "apartment_6_10f": "共同住宅（6〜10階建）",
    "apartment_11f_plus": "共同住宅（11階建以上）",
}
Counts = dict[str, float]


def _number(cell: object) -> float:
    """表のセルを数にする。「-」は該当する世帯がないこと（0）。"""
    text = str(cell).strip().replace(",", "")
    return 0.0 if text == "-" else float(text)


def _split(total: float, values: list[object]) -> Counts:
    """[一戸建, 長屋建, 共同住宅, 1・2階, 3〜5階, 6〜10階, 11階以上…] を区分ごとの数にし、合計を確かめる。"""
    detached, row, apartment, low, mid, high, *tower = [_number(value) for value in values]
    if low + mid + high + sum(tower) != apartment:
        raise ValueError("共同住宅の階数別の合計が、共同住宅の総数と合いません")
    if not 0 <= total - (detached + row + apartment) <= total * 0.01:
        raise ValueError("建て方別の合計が、主世帯の総数と合いません（差は「その他」のはず）")
    return dict(zip(TYPES, (detached, row, low, mid, high, sum(tower)), strict=True))


def _expect(actual: object, wanted: str, label: str) -> None:
    if documents.normalize(wanted) not in documents.normalize(str(actual)):
        raise ValueError(f"{label}: 「{wanted}」のはずが「{actual}」です")


def _year_2000(body: bytes) -> Counts:
    sheet = xlrd.open_workbook(file_contents=body).sheet_by_index(0)
    for column, label in ((16, "一戸建"), (17, "長屋建")):
        _expect(sheet.cell_value(10, column), label, f"2000年の表の{column}列")
    for column, label in ((18, "総数"), (19, "1・2階建"), (22, "11階建")):
        _expect(sheet.cell_value(11 if column == 18 else 12, column), label, f"2000年の表の{column}列")
    for r in range(sheet.nrows):
        # 住宅の所有の関係の番号 2 が「一般世帯数・主世帯」
        if str(sheet.cell_value(r, 1)).strip() == f"{CODE}00" and sheet.cell_value(r, 5) == 2.0:
            _expect(sheet.cell_value(r, 11), "主世帯", "2000年の表の行")
            row = sheet.row_values(r)
            return _split(_number(row[15]), row[16:23])
    raise ValueError(f"2000年の表に {CITY} の行がありません")


def _csv_rows(body: bytes) -> list[list[str]]:
    return list(csv.reader(io.StringIO(body.decode("cp932"))))


def _year_2005(body: bytes) -> Counts:
    rows = _csv_rows(body)
    _expect(rows[1][1], "住宅に住む主世帯数", "2005年の表の題")
    for column, label in ((9, "一戸建"), (10, "長屋建"), (11, "共同住宅"), (15, "11階建以上")):
        _expect(rows[4][column], label, f"2005年の表の{column}列")
    row = next(r for r in rows if len(r) > 16 and r[1] == CODE and r[2] == "" and r[7] == "総数")
    _expect(row[6], CITY, "2005年の表の行")
    return _split(_number(row[8]), list(row[9:16]))


def _csv_year(header_row: int, first: int, label_column: int, floor_area: bool) -> Callable[[bytes], Counts]:
    """2010年・2015年の表（CSV）。first は「総数（住宅の建て方）」の列。"""

    def read(body: bytes) -> Counts:
        rows = _csv_rows(body)
        for offset, label in ((0, "総数"), (1, "一戸建"), (2, "長屋建"), (3, "共同住宅"), (8, "15階建以上")):
            _expect(rows[header_row][first + offset], label, f"表の{first + offset}列")
        for row in rows:
            # 地域識別コード 2 は市の全域（d は人口集中地区）。seIX.0001 は一般世帯数、ju6BS.0002 は主世帯
            if len(row) <= first or row[2:5] != [CODE, "2", "seIX.0001"] or row[6] != "ju6BS.0002":
                continue
            if floor_area and row[8] != "juM6.0000":  # 延べ面積の総数だけ
                continue
            _expect(row[label_column], "主世帯", "表の行")
            return _split(_number(row[first]), list(row[first + 1 : first + 9]))
        raise ValueError(f"表に {CITY} の行がありません")

    return read


def _xlsx_year(title: str) -> Callable[[bytes], Counts]:
    """2020年・2025年の表（Excel）。"""

    def read(body: bytes) -> Counts:
        sheet = openpyxl.load_workbook(io.BytesIO(body), read_only=True, data_only=True).worksheets[0]
        labels: list[str] | None = None
        heading = ""
        for index, cells in enumerate(sheet.iter_rows(values_only=True)):
            row = [str(cell) for cell in cells if cell is not None]
            if index < 2:
                heading += "".join(row)
            if "0_総数" in row and "11_一戸建" in row:
                labels = row[row.index("0_総数") :]
            if f"{CODE}_{CITY}" in row and "11_主世帯" in row:
                _expect(heading, title, "表の題")
                if labels is None:
                    raise ValueError("列の見出しが見つかりません")
                if "不詳補完値" in heading:
                    raise ValueError("不詳補完値の表です（原数値を使う）")
                values = dict(zip(labels, row[row.index("11_主世帯") + 1 :], strict=True))
                wanted = ["11_一戸建", "12_長屋建", "13_共同住宅"]
                wanted += [name for name in labels if name.startswith("130")]
                return _split(_number(values["0_総数"]), [values[name] for name in wanted])
        raise ValueError(f"表に {CITY} の行がありません")

    return read


# 年 → (statInfId, fileKind, 保存する名前, 表の名前, 読み方)
TABLES: dict[int, tuple[str, int, str, str, Callable[[bytes], Counts]]] = {
    2000: (
        "000000030E87", 0, "2000_a023-2_28.xls",
        "平成12年 第19表（人口20万以上の市、兵庫県）", _year_2000,
    ),
    2005: (
        "000025514305", 1, "2005_small_area_08_28.csv",
        "平成17年 小地域集計 第8表（兵庫県）の市の総数", _year_2005,
    ),
    2010: (
        "000012462349", 1, "2010_19-2_28.csv",
        "平成22年 人口等基本集計 第19-2表（兵庫県）", _csv_year(10, 11, 10, True),
    ),
    2015: (
        "000031473044", 1, "2015_19-2_28.csv",
        "平成27年 人口等基本集計 第19-2表（兵庫県）", _csv_year(6, 9, 8, False),
    ),
    2020: (
        "000032142552", 0, "2020_b19_04.xlsx",
        "令和2年 人口等基本集計 第19-4表（原数値）", _xlsx_year("令和2年国勢調査"),
    ),
    2025: (
        "000040506530", 0, "2025_b24_04.xlsx",
        "令和7年 人口等基本集計 第24-4表（原数値）", _xlsx_year("令和7年国勢調査"),
    ),
}


def _housing_series() -> list[Series]:
    by_type: dict[str, dict[int, float]] = {key: {} for key in TYPES}
    refs: list[dict[str, str]] = []
    for year, (stat_id, kind, filename, table, read) in TABLES.items():
        got: Downloaded = download(
            f"https://www.e-stat.go.jp/stat-search/file-download?statInfId={stat_id}&fileKind={kind}",
            CENSUS,
            filename,
        )
        for key, value in read(got.body).items():
            by_type[key][year] = value
        refs.append(source_ref(CENSUS, got, f"{table}、{stat_id}、地域コード {CODE}"))
    out: list[Series] = []
    for key, label in TYPES.items():
        points, missing = make_points(by_type[key])
        out.append(
            Series(
                id=f"{PREFIX}.main_households_{key}",
                place=PLACE,
                title=f"宝塚市の{label}に住む主世帯の数",
                unit="世帯",
                period="calendar_year",
                aggregation="point_in_time",
                reference_date="10-01",
                price_basis={"kind": "not_applicable"},
                points=points,
                sources=refs,
                note="国勢調査（各年10月1日現在、5年ごと）。主世帯は、住宅に住む一般世帯から間借りを除いた"
                "もの。階数は、世帯が住む階ではなく建物全体の階数。2020・2025年は不詳を補完していない"
                "原数値。1995年以前の表は e-Stat のデータベースだけにあり、まだ入れていない。",
                missing_years=missing,
            )
        )
    return out


DAMAGE_YEAR = 1995
DAMAGE = {
    "destroyed": ("全壊", 3559.0, "3,559"),
    "half_destroyed": ("半壊", 9313.0, "9,313"),
}


def _damage_series() -> list[Series]:
    registry = json.loads(SOURCES_JSON.read_text(encoding="utf-8"))
    ref = documents.verify(
        documents.Evidence(
            "jp-ndma-website",
            "https://www.bousai.go.jp/kaigirep/houkokusho/hukkousesaku/saigaitaiou/output_html_1/"
            "case199501.html",
            "災害対応資料集「平成7年阪神・淡路大震災」1. 災害の概要（市町別の被害の表）",
            # 宝塚市の行：死者（率）・全壊・半壊・計
            ("宝塚市117（1.83）" + "".join(text for _, _, text in DAMAGE.values()) + "12,872",),
        ),
        {record["id"] for record in registry["sources"]},
        "宝塚市の震災の被害",
    )
    out: list[Series] = []
    for key, (label, value, _) in DAMAGE.items():
        points, missing = make_points({DAMAGE_YEAR: value})
        out.append(
            Series(
                id=f"{PREFIX}.earthquake_houses_{key}",
                place=PLACE,
                title=f"阪神・淡路大震災で{label}した宝塚市の住宅",
                unit="棟",
                period="calendar_year",
                aggregation="annual_flow",
                price_basis={"kind": "not_applicable"},
                points=points,
                sources=[ref],
                note="1995年1月17日の地震の被害。棟の数で、世帯の数とは違う。",
                missing_years=missing,
            )
        )
    return out


def build() -> list[Series]:
    return [*_housing_series(), *_damage_series()]

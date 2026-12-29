"""市区町村の住宅の建て方（国勢調査）と、震災の住宅の被害を作る（第2段階：街並みビュー）。

- 住宅の建て方別の主世帯数：国勢調査の2000〜2025年（5年ごと）。e-Stat の「ファイル」のダウンロード URL
  から取る（スクレイピングはしない）。年によって表の形が違うので、年ごとに読み方を分けている。
  2005年は市区町村の表がファイルになっていないため、小地域集計の市の合計の行を使う。この表は
  「主世帯」（間借りと住宅以外の世帯を除く）だけなので、ほかの年も「主世帯」の行にそろえる。
  2020・2025年は不詳を補完していない「原数値」。
  1980〜1995年の表は e-Stat のデータベースだけにあり、API キー（利用登録）が要るので入れていない
  （data/TODO.md）。
- 震災の住宅の被害：市ごとの出来事カード（jp-28214-1995-earthquake-damage など）と同じ、内閣府の災害対応資料集の表。
"""

from __future__ import annotations

import csv
import functools
import io
import json
import re
from collections.abc import Callable, Sequence

import openpyxl
import xlrd

from . import documents
from .common import (
    HOME_PLACES,
    PREFECTURES,
    SOURCES_JSON,
    Downloaded,
    Series,
    download,
    make_points,
    prefecture_code,
    source_ref,
)

CENSUS = "jp-stat-census"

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
# 政令指定都市の区。2000・2005年の表には市の合計の行がなく、区の行だけがある。
# 大阪市の24区は 27102 都島区〜27128 中央区（101・105・110・112 は使われていない番号）、神戸市の9区は 28101 東灘区〜
# 28111 西区（103・104 は使われていない番号）、京都市の11区は 26101 北区〜26111 西京区
WARDS = {
    "27100": tuple(f"27{n}" for n in range(102, 129) if n not in (105, 110, 112)),
    "28100": tuple(f"28{n}" for n in range(101, 112) if n not in (103, 104)),
    "26100": tuple(f"26{n}" for n in range(101, 112)),
}
# 表のファイルを読んで、市（5桁のコードと名前）の値を返す
Reader = Callable[[bytes, str, str], Counts]


def _number(cell: object) -> float:
    """表のセルを数にする。「-」は該当する世帯がないこと（0）。"""
    text = str(cell).strip().replace(",", "")
    return 0.0 if text == "-" else float(text)


def _split(total: float, values: Sequence[object]) -> Counts:
    """[一戸建, 長屋建, 共同住宅, 1・2階, 3〜5階, 6〜10階, 11階以上…] を区分ごとの数にし、合計を確かめる。"""
    detached, row, apartment, low, mid, high, *tower = [_number(value) for value in values]
    # 2010年の西宮市は、元の表で階数別の合計が総数より1世帯少ない。1世帯までの差は元の表のまま使う
    if not 0 <= apartment - (low + mid + high + sum(tower)) <= 1:
        raise ValueError("共同住宅の階数別の合計が、共同住宅の総数と合いません")
    if not 0 <= total - (detached + row + apartment) <= total * 0.01:
        raise ValueError("建て方別の合計が、主世帯の総数と合いません（差は「その他」のはず）")
    return dict(zip(TYPES, (detached, row, low, mid, high, sum(tower)), strict=True))


def _expect(actual: object, wanted: str, label: str) -> None:
    if documents.normalize(wanted) not in documents.normalize(str(actual)):
        raise ValueError(f"{label}: 「{wanted}」のはずが「{actual}」です")


def _year_2000(body: bytes, code: str, city: str) -> Counts:
    sheet = xlrd.open_workbook(file_contents=body).sheet_by_index(0)
    for column, label in ((16, "一戸建"), (17, "長屋建")):
        _expect(sheet.cell_value(10, column), label, f"2000年の表の{column}列")
    for column, label in ((18, "総数"), (19, "1・2階建"), (22, "11階建")):
        _expect(sheet.cell_value(11 if column == 18 else 12, column), label, f"2000年の表の{column}列")
    codes = {f"{area}00" for area in _areas(code)}
    found: dict[str, list[float]] = {}
    for r in range(sheet.nrows):
        # 住宅の所有の関係の番号 2 が「一般世帯数・主世帯」
        area = str(sheet.cell_value(r, 1)).strip()
        if area in codes and sheet.cell_value(r, 5) == 2.0:
            _expect(sheet.cell_value(r, 11), "主世帯", "2000年の表の行")
            if area in found:
                raise ValueError(f"2000年の表に {city} の行（{area}）が2つあります")
            found[area] = [_number(cell) for cell in sheet.row_values(r)[15:23]]
    if set(found) != codes:
        raise ValueError(f"2000年の表に {city} の行がありません: {sorted(codes - set(found))}")
    total, *values = _sum_rows(list(found.values()))
    return _split(total, values)


def _areas(code: str) -> tuple[str, ...]:
    """市の値を作る行のコード。政令指定都市はすべての区。"""
    return WARDS.get(code, (code,))


def _sum_rows(rows: list[list[float]]) -> list[float]:
    return [sum(column) for column in zip(*rows, strict=True)]


@functools.lru_cache(maxsize=None)
def _csv_rows(body: bytes) -> list[list[str]]:
    return list(csv.reader(io.StringIO(body.decode("cp932"))))


def _year_2005(body: bytes, code: str, city: str) -> Counts:
    rows = _csv_rows(body)
    _expect(rows[1][1], "住宅に住む主世帯数", "2005年の表の題")
    for column, label in ((9, "一戸建"), (10, "長屋建"), (11, "共同住宅"), (15, "11階建以上")):
        _expect(rows[4][column], label, f"2005年の表の{column}列")
    found: list[list[float]] = []
    for area in _areas(code):
        row = next(r for r in rows if len(r) > 16 and r[1] == area and r[2] == "" and r[7] == "総数")
        _expect(row[6], city, "2005年の表の行")
        found.append([_number(cell) for cell in row[8:16]])
    total, *values = _sum_rows(found)
    return _split(total, values)


def _csv_year(header_row: int, first: int, label_column: int, floor_area: bool) -> Reader:
    """2010年・2015年の表（CSV）。first は「総数（住宅の建て方）」の列。"""

    def read(body: bytes, code: str, city: str) -> Counts:
        rows = _csv_rows(body)
        for offset, label in ((0, "総数"), (1, "一戸建"), (2, "長屋建"), (3, "共同住宅"), (8, "15階建以上")):
            _expect(rows[header_row][first + offset], label, f"表の{first + offset}列")
        for row in rows:
            # 地域識別コード 1 は政令指定都市、2 は市、3 は町村の全域（d は人口集中地区）。seIX.0001 は一般世帯数、ju6BS.0002 は主世帯
            if len(row) <= first or row[2] != code or row[3] not in ("1", "2", "3") or row[4] != "seIX.0001" or row[6] != "ju6BS.0002":
                continue
            if floor_area and row[8] != "juM6.0000":  # 延べ面積の総数だけ
                continue
            _expect(row[label_column], "主世帯", "表の行")
            return _split(_number(row[first]), list(row[first + 1 : first + 9]))
        raise ValueError(f"表に {city} の行がありません")

    return read


@functools.lru_cache(maxsize=None)
def _xlsx_rows(body: bytes) -> list[tuple[object, ...]]:
    sheet = openpyxl.load_workbook(io.BytesIO(body), read_only=True, data_only=True).worksheets[0]
    return list(sheet.iter_rows(values_only=True))


def _xlsx_year(title: str) -> Reader:
    """2020年・2025年の表（Excel）。"""

    def read(body: bytes, code: str, city: str) -> Counts:
        labels: list[str] | None = None
        heading = ""
        for index, cells in enumerate(_xlsx_rows(body)):
            row = [str(cell) for cell in cells if cell is not None]
            if index < 2:
                heading += "".join(row)
            if "0_総数" in row and "11_一戸建" in row:
                labels = row[row.index("0_総数") :]
            if f"{code}_{city}" in row and "11_主世帯" in row:
                _expect(heading, title, "表の題")
                if labels is None:
                    raise ValueError("列の見出しが見つかりません")
                if "不詳補完値" in heading:
                    raise ValueError("不詳補完値の表です（原数値を使う）")
                values = dict(zip(labels, row[row.index("11_主世帯") + 1 :], strict=True))
                wanted = ["11_一戸建", "12_長屋建", "13_共同住宅"]
                wanted += [name for name in labels if name.startswith("130")]
                return _split(_number(values["0_総数"]), [values[name] for name in wanted])
        raise ValueError(f"表に {city} の行がありません")

    return read


# 年 → (表の名前, 読み方)
TABLES: dict[int, tuple[str, Reader]] = {
    2000: ("平成12年 第19表（人口20万以上の市、{pref}）", _year_2000),
    2005: ("平成17年 小地域集計 第8表（{pref}）の市の総数", _year_2005),
    2010: ("平成22年 人口等基本集計 第19-2表（{pref}）", _csv_year(10, 11, 10, True)),
    2015: ("平成27年 人口等基本集計 第19-2表（{pref}）", _csv_year(6, 9, 8, False)),
    2020: ("令和2年 人口等基本集計 第19-4表（原数値）", _xlsx_year("令和2年国勢調査")),
    2025: ("令和7年 人口等基本集計 第24-4表（原数値）", _xlsx_year("令和7年国勢調査")),
}
# (年, 都道府県) → (statInfId, fileKind, 保存する名前)。2020・2025年は全国で1つのファイル
FILES: dict[tuple[int, str], tuple[str, int, str]] = {
    (2000, "28"): ("000000030E87", 0, "2000_a023-2_28.xls"),
    (2000, "27"): ("000000030DF0", 0, "2000_a023-2_27.xls"),
    (2000, "26"): ("000000030D72", 0, "2000_a023-2_26.xls"),
    (2005, "28"): ("000025514305", 1, "2005_small_area_08_28.csv"),
    (2005, "27"): ("000025514290", 1, "2005_small_area_08_27.csv"),
    (2005, "26"): ("000025514274", 1, "2005_small_area_08_26.csv"),
    (2010, "28"): ("000012462349", 1, "2010_19-2_28.csv"),
    (2010, "27"): ("000012462283", 1, "2010_19-2_27.csv"),
    (2010, "26"): ("000012462217", 1, "2010_19-2_26.csv"),
    (2015, "28"): ("000031473044", 1, "2015_19-2_28.csv"),
    (2015, "27"): ("000031472979", 1, "2015_19-2_27.csv"),
    (2015, "26"): ("000031472914", 1, "2015_19-2_26.csv"),
    **{(2020, pref): ("000032142552", 0, "2020_b19_04.xlsx") for pref in PREFECTURES},
    **{(2025, pref): ("000040506530", 0, "2025_b24_04.xlsx") for pref in PREFECTURES},
}


def _housing_series(place: str, city: str) -> list[Series]:
    code = place.removeprefix("JP-")
    by_type: dict[str, dict[int, float]] = {key: {} for key in TYPES}
    refs: list[dict[str, str]] = []
    pref = prefecture_code(place)
    for year, (table, read) in TABLES.items():
        if year == ONLY_IN_LARGE_CITY_TABLE and place not in LARGE_CITIES_2000:
            continue
        stat_id, kind, filename = FILES[year, pref]
        got: Downloaded = download(
            f"https://www.e-stat.go.jp/stat-search/file-download?statInfId={stat_id}&fileKind={kind}",
            CENSUS,
            filename,
        )
        for key, value in read(got.body, code, city).items():
            by_type[key][year] = value
        area = f"{len(WARDS[code])}区の合計" if code in WARDS and year in (2000, 2005) else f"地域コード {code}"
        refs.append(
            source_ref(CENSUS, got, f"{table.format(pref=PREFECTURES[pref])}、{stat_id}、{area}")
        )
    out: list[Series] = []
    for key, label in TYPES.items():
        points, missing = make_points(by_type[key])
        out.append(
            Series(
                id=f"jp-{code}.main_households_{key}",
                place=place,
                title=f"{city}の{label}に住む主世帯の数",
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


# 2000年の表は人口20万以上の市だけ。ほかの市町は載っていない（data/TODO.md）
ONLY_IN_LARGE_CITY_TABLE = 2000
LARGE_CITIES_2000 = {
    "JP-28202",
    "JP-28204",
    "JP-28214",
    "JP-27100",
    "JP-27203",
    "JP-27205",
    "JP-27207",
    "JP-27211",
    "JP-28100",
    "JP-26100",
}


DAMAGE_YEAR = 1995
DAMAGE_LABELS = {"destroyed": "全壊", "half_destroyed": "半壊"}
# 大阪府の市町はこの表に載っていないので、被害の数はまだない（data/TODO.md）。三田市・猪名川町は、県の表（HYOGO_DAMAGE_URL）から取る
# 市 → （表の行：死者（率）・全壊・半壊・計、全壊、半壊）
DAMAGE = {
    "JP-28214": ("宝塚市117（1.83）3,5599,31312,872", 3559, 9313),
    "JP-28202": ("尼崎市49（0.77）5,68836,00241,690", 5688, 36002),
    "JP-28204": ("西宮市1,126（17.59）20,66714,59735,264", 20667, 14597),
    "JP-28206": ("芦屋市443（6.92）3,9153,5717,486", 3915, 3571),
    "JP-28207": ("伊丹市22（0.34）1,3957,4998,894", 1395, 7499),
    "JP-28217": ("川西市4（0.06）5542,7283,282", 554, 2728),
    "JP-28100": ("神戸市4,564（71.29）61,80051,125112,925", 61800, 51125),
}


HYOGO_DAMAGE_URL = "https://web.pref.hyogo.lg.jp/kk42/pa20_000000006.html"
# 県の表の列：市町名、死者、行方不明者、負傷者（重傷・軽傷・計）、全壊（棟・世帯）、半壊（棟・世帯）、一部損壊（棟）
HYOGO_DAMAGE_COLUMNS = {"destroyed": 6, "half_destroyed": 8}
HYOGO_DAMAGE_PLACES = ("JP-28219", "JP-28301")


def _hyogo_damage() -> tuple[dict[str, list[int]], dict[str, str]]:
    """兵庫県の「市町被害数値」の、三田市・猪名川町の全壊・半壊の棟数。

    被害のなかった欄は空白になっている。どの列も、空白を0として足した41市町の合計が県の計と同じことを確かめて、
    空白を0として使う（値がないのではなく、被害がなかった）。
    """
    label = "阪神・淡路大震災の市町被害数値（平成18年5月19日消防庁確定）"
    evidence = documents.Evidence("jp-hyogo-website", HYOGO_DAMAGE_URL, label, ("平成18年5月19日消防庁確定",))
    registry = json.loads(SOURCES_JSON.read_text(encoding="utf-8"))
    ref = documents.verify(evidence, {record["id"] for record in registry["sources"]}, label)
    body = documents.fetch(evidence)[0].body.decode("utf-8")
    rows = [
        [documents.normalize(documents.html_text(cell.encode())) for cell in re.findall(r"<t[hd][^>]*>(.*?)</t[hd]>", row, re.S)]
        for row in re.findall(r"<tr.*?</tr>", body, re.S)
    ]
    if rows[0] != ["市町名", "死者", "行方不明者", "負傷者", "全壊", "半壊", "一部損壊"]:
        raise ValueError(f"{label}の列が想定と違います: {rows[0]}")
    counts = {row[0]: [int(cell.replace(",", "") or 0) for cell in row[1:]] for row in rows if len(row) == 11}
    total = counts.pop("合計")
    if len(counts) != 41 or [sum(column) for column in zip(*counts.values(), strict=True)] != total:
        raise ValueError(f"{label}の市町の合計が、県の計と合いません")
    return {
        place: [counts[HOME_PLACES[place]][column - 1] for column in HYOGO_DAMAGE_COLUMNS.values()]
        for place in HYOGO_DAMAGE_PLACES
    }, ref


def _damage_series(place: str, city: str) -> list[Series]:
    if place in HYOGO_DAMAGE_PLACES:
        by_place, ref = _hyogo_damage()
        return _damage_points(place, city, by_place[place], ref, "被害のなかった欄は元の表で空白になっている。")
    row, *counts = DAMAGE[place]
    if not row.endswith(f"{sum(counts):,}"):
        raise ValueError(f"{city}の全壊と半壊の合計が、表の計と合いません")
    registry = json.loads(SOURCES_JSON.read_text(encoding="utf-8"))
    ref = documents.verify(
        documents.Evidence(
            "jp-ndma-website",
            "https://www.bousai.go.jp/kaigirep/houkokusho/hukkousesaku/saigaitaiou/output_html_1/"
            "case199501.html",
            "災害対応資料集「平成7年阪神・淡路大震災」1. 災害の概要（市町別の被害の表）",
            (row,),
        ),
        {record["id"] for record in registry["sources"]},
        f"{city}の震災の被害",
    )
    return _damage_points(place, city, counts, ref, "")


def _damage_points(place: str, city: str, counts: list[int], ref: dict[str, str], extra: str) -> list[Series]:
    out: list[Series] = []
    for (key, label), value in zip(DAMAGE_LABELS.items(), counts, strict=True):
        points, missing = make_points({DAMAGE_YEAR: float(value)})
        out.append(
            Series(
                id=f"{place.lower()}.earthquake_houses_{key}",
                place=place,
                title=f"阪神・淡路大震災で{label}した{city}の住宅",
                unit="棟",
                period="calendar_year",
                aggregation="annual_flow",
                price_basis={"kind": "not_applicable"},
                points=points,
                sources=[ref],
                note="1995年1月17日の地震の被害。棟の数で、世帯の数とは違う。" + extra,
                missing_years=missing,
            )
        )
    return out


def build() -> list[Series]:
    return [
        series
        for place, city in HOME_PLACES.items()
        for series in (
            *_housing_series(place, city),
            *(_damage_series(place, city) if place in DAMAGE or place in HYOGO_DAMAGE_PLACES else ()),
        )
    ]

"""職業安定業務統計（厚生労働省）の長期時系列表から、有効求人倍率（暦年、パートタイムを含む一般）を取る（P5）。

e-Stat の「一般職業紹介状況」長期時系列表 表番号1「労働市場関係指標（求人倍率・就職率・充足率・求人数・
求職者数・就職件数）」の Excel（シート「第１表」）を使う。1963〜2025年の暦年の行（A列が「1963年」など）の
E列（有効求人倍率、実数）。年の値は月平均（表の注2）。

この表は毎月、新しい statInfId で出し直される。ここでは取得した版（2026年10月分まで、2026-12-01 公表）の
ID を固定する。取り直すときは、一覧（tclass1=000001251121 の表番号1）から新しい ID を探して書き換える。
e-Stat のファイルのダウンロード URL から取る。スクレイピングはしない。
"""

from __future__ import annotations

import io
import re
import unicodedata

import openpyxl

from .common import Series, download, make_points, round_value, source_ref

SOURCE_ID = "jp-mhlw-employment-referrals"
STAT_INF_ID = "000040533418"
URL = f"https://www.e-stat.go.jp/stat-search/file-download?statInfId={STAT_INF_ID}&fileKind=0"
SHEET = "第１表"
YEAR_COL, PERIOD_COL, RATIO_COL = 0, 2, 4  # 0始まり：A 西暦、C 期間（四半期・月）、E 有効求人倍率（実数）
YEAR_ROW = re.compile(r"^(\d{4})年$")


def _key(text: object) -> str:
    return "".join(unicodedata.normalize("NFKC", str(text)).split())


def build() -> list[Series]:
    got = download(URL, SOURCE_ID, f"shokugyo_shoukai_long_{STAT_INF_ID}.xlsx")
    book = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)
    rows = [tuple(row) for row in book[SHEET].iter_rows(values_only=True)]

    head = _key("".join(str(c) for row in rows[:4] for c in row if c))
    for phrase in ("労働市場関係指標", "パートタイムを含む一般", "有効求人倍率", "実数"):
        if _key(phrase) not in head:
            raise ValueError(f"表の見出しに「{phrase}」が見つかりません")
    if _key(rows[2][RATIO_COL]) != "有効求人倍率":
        raise ValueError(f"E列が有効求人倍率ではありません: {rows[2][RATIO_COL]}")

    values: dict[int, float] = {}
    for row in rows:
        match = YEAR_ROW.match(_key(row[YEAR_COL])) if row[YEAR_COL] is not None else None
        if match is None or row[PERIOD_COL] not in (None, ""):
            continue  # 年度・四半期・月の行や注は使わない（暦年の行は C列が空）
        ratio = row[RATIO_COL]
        if not isinstance(ratio, (int, float)):
            raise ValueError(f"{match.group(1)}年の有効求人倍率が数値ではありません: {ratio}")
        year = int(match.group(1))
        if year in values:
            raise ValueError(f"{year}年の行が2つあります")
        values[year] = round_value(float(ratio), 2)

    if values.get(1963) is None or values.get(2025) is None:
        raise ValueError("1963年か2025年の行が見つかりません")
    points, missing = make_points(values)
    return [
        Series(
            id="jp.job_openings_ratio",
            place="JP",
            title="有効求人倍率（パートタイムを含む一般）",
            unit="倍",
            period="calendar_year",
            aggregation="annual_average",
            price_basis={"kind": "not_applicable"},
            points=points,
            sources=[
                source_ref(
                    SOURCE_ID,
                    got,
                    f"一般職業紹介状況 長期時系列表 第1表 労働市場関係指標（statInfId={STAT_INF_ID}）の"
                    "暦年の行、有効求人倍率（実数）",
                )
            ],
            note=(
                "公共職業安定所（ハローワーク）の有効求人数÷有効求職者数。新規学卒者を除き、パートタイムを含む。"
                "年の値は月平均。1972年以前は沖縄を含まない。ハローワークを通さない求人・求職は入らない。"
            ),
            missing_years=missing,
        )
    ]

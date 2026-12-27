"""主人公の寿命の判定に使う、日本の年齢別の死亡率を取得・整形する（2100年までの延長）。

| 出典 | 使う値 | 期間 | 種類 |
| --- | --- | --- | --- |
| 国立社会保障・人口問題研究所「日本版死亡データベース」 | 男女別の生命表（1歳×1年）の生存数 lx・死亡数 dx | 1985〜2025年 | fact |
| 同「日本の将来推計人口（令和5年推計）」表7 将来生命表（死亡中位） | 男女別の生存数 lx・死亡率 nqx | 2026〜2070年 | projection |
| （延長） | 2070年の値で一定。社人研の長期参考推計と同じ仮定 | 2071〜2100年 | extrapolation |

主人公は性別を持たない（packages/engine/src/life/DESIGN.md）ので、男女10万人ずつで始めた生命表を合わせた死亡率
（男女の死亡数の合計 ÷ 生存数の合計）にする。どの期間も同じ計算なので、つなぎ目で定義が変わらない。
1985年からにしているのは、設計上いちばん早い生年（1920年）の人が65歳になる年だから。
"""

from __future__ import annotations

import io
import re

import openpyxl

from .common import Downloaded, download, round_value, source_ref

JMD = "jp-ipss-mortality-database"
IPSS_NATIONAL = "jp-ipss-population-projection-2023"
JMD_BASE = "https://www.ipss.go.jp/p-toukei/JMD/00/STATS/"
FUTURE_URL = (
    "https://www.ipss.go.jp/pp-zenkoku/j/zenkoku2023/db_zenkoku2023/s_tables/ATable7.xlsx"
)

FIRST_YEAR = 1985
FIRST_FUTURE_YEAR = 2026
LAST_FUTURE_YEAR = 2070
LAST_YEAR = 2100
AGE_FROM = 65
AGE_TO = 104  # 将来生命表が1歳ごとの死亡率を載せている最後の年齢（105歳以上は1つの区分）

Survivors = dict[int, dict[int, tuple[float, float]]]  # 年 → 年齢 → (生存数, 死亡率)


def _jmd(filename: str, sex: str) -> tuple[Downloaded, Survivors]:
    def validate(body: bytes) -> None:
        if f"Life tables (period 1x1), {sex}" not in body.decode("utf-8", "replace")[:200]:
            raise ValueError(f"{filename} は想定した生命表ではありません")

    downloaded = download(f"{JMD_BASE}{filename}", JMD, filename, validate=validate)
    out: Survivors = {}
    for line in downloaded.body.decode("utf-8").splitlines():
        cells = line.split()
        if len(cells) != 10 or not cells[0].isdigit():
            continue
        year, age = int(cells[0]), int(cells[1].removesuffix("+"))
        if year >= FIRST_YEAR and AGE_FROM <= age <= AGE_TO:
            out.setdefault(year, {})[age] = (float(cells[5]), float(cells[3]))
    return downloaded, out


def _future() -> tuple[Downloaded, dict[str, Survivors]]:
    def validate(body: bytes) -> None:
        book = openpyxl.load_workbook(io.BytesIO(body), read_only=True, data_only=True)
        title = str(book.worksheets[0].cell(1, 1).value)
        if "将来生命表:中位仮定" not in title:
            raise ValueError(f"将来生命表ではありません: {title}")

    downloaded = download(FUTURE_URL, IPSS_NATIONAL, "ATable7.xlsx", validate=validate)
    book = openpyxl.load_workbook(io.BytesIO(downloaded.body), read_only=True, data_only=True)
    out: dict[str, Survivors] = {"M": {}, "F": {}}
    for sheet in book.worksheets:
        rows = [tuple(row) for row in sheet.iter_rows(values_only=True)]
        head = "".join(str(row[0]) for row in rows[:4] if row and row[0] is not None)
        found = re.search(r"令和\s*\d+\((\d{4})\)年", head)
        if found is None:
            raise ValueError(f"将来生命表のシート {sheet.title} の年が分かりません")
        year = int(found.group(1))
        sex = "M" if "①男" in head else "F" if "②女" in head else None
        if sex is None or not sheet.title.endswith(sex):
            raise ValueError(f"将来生命表のシート {sheet.title} の男女が分かりません")
        ages: dict[int, tuple[float, float]] = {}
        for row in rows:
            for start in (0, 6):  # 0〜54歳と55歳以上の2段組
                cells = row[start : start + 3]
                if len(cells) == 3 and isinstance(cells[0], int) and cells[1] is not None:
                    ages[cells[0]] = (float(cells[2]), float(cells[1]))
        out[sex][year] = ages
    return downloaded, out


def _combined(male: dict[int, tuple[float, float]], female: dict[int, tuple[float, float]]) -> list[float]:
    """男女の死亡数の合計 ÷ 生存数の合計（65〜104歳）。"""
    out = []
    for age in range(AGE_FROM, AGE_TO + 1):
        (lm, qm), (lf, qf) = male[age], female[age]
        out.append(round_value((lm * qm + lf * qf) / (lm + lf), 5))
    return out


def build() -> dict[str, object]:
    male_file, male = _jmd("mltper_1x1.txt", "Males")
    female_file, female = _jmd("fltper_1x1.txt", "Females")
    future_file, future = _future()
    years: list[dict[str, object]] = []
    for year in range(FIRST_YEAR, FIRST_FUTURE_YEAR):
        years.append({"year": year, "kind": "fact", "rates": _combined(male[year], female[year])})
    for year in range(FIRST_FUTURE_YEAR, LAST_FUTURE_YEAR + 1):
        rates = _combined(future["M"][year], future["F"][year])
        years.append({"year": year, "kind": "projection", "rates": rates})
    last = years[-1]["rates"]
    for year in range(LAST_FUTURE_YEAR + 1, LAST_YEAR + 1):
        years.append({"year": year, "kind": "extrapolation", "rates": last})
    return {
        "id": "jp.mortality",
        "place": "JP",
        "title": "65歳から104歳の、1年のうちに亡くなる割合（男女計）",
        "unit": "割合（0〜1）",
        "ageFrom": AGE_FROM,
        "ageTo": AGE_TO,
        "years": years,
        "sources": [
            source_ref(JMD, male_file, "全国 生命表（1歳×1年）男 mltper_1x1.txt"),
            source_ref(JMD, female_file, "全国 生命表（1歳×1年）女 fltper_1x1.txt"),
            source_ref(IPSS_NATIONAL, future_file, "表7 男女、年齢別将来生命表：中位仮定（2026〜2070年）"),
        ],
        "note": "男女10万人ずつで始めた生命表を合わせて計算した（男女の死亡数の合計 ÷ 生存数の合計）。"
        "2025年までは日本版死亡データベース、2026〜2070年は社人研の将来生命表（死亡中位）、2071年以降は"
        "社人研の長期参考推計と同じく2070年の値で一定（extrapolation）。",
    }

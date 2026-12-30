"""公式の将来推計人口（P7：未来シナリオ）を取得・整形する。

| 出典 | 内容 | 使う値 |
| --- | --- | --- |
| 国立社会保障・人口問題研究所「日本の将来推計人口（令和5年推計）」 | 日本の総人口（外国人を含む）、年齢3区分、合計特殊出生率。2021〜2070年の毎年 | 出生中位・高位・低位（いずれも死亡中位） |
| 同「長期参考推計」 | 同じ項目（出生率を除く）。2071〜2120年 | 2100年まで。同じ3本 |
| 同「日本の地域別将来推計人口（令和5年推計）」 | 市区町村の男女5歳階級別人口。2020〜2050年の5年ごと | 宝塚市（出生中位・死亡中位の1本だけ） |
| 国連「World Population Prospects 2024」 | アメリカの総人口（7月1日）、年齢5歳階級別人口、合計特殊出生率。2024〜2100年 | 中位推計（Medium）だけ |

- 推計の値は種類を `projection` にする（ルール2）。値は推計のまま使い、実績とのつなぎ目で水準を合わせない
  （推計の値を書き換えないため。つなぎ目の差は画面の注で示す）。
- 日本の2071年以降は、社人研が仮定を2070年の値で一定にして機械的に延ばした「長期参考推計」なので、種類を
  `extrapolation` にする（公表している推計の本体は2070年まで）。合計特殊出生率は、その仮定どおり2070年の値で一定とする。
- 地域別推計は2050年まで。2055・2060年は、2045〜2050年の5年間の変化（人口は伸び率、割合は差）が
  続くとして延ばし、種類を `extrapolation` にする（CLAUDE.md 7章）。2065年からは、同じ5年の変化を50年も
  続けると根拠が薄くなるので、全国の推計（出生中位）の5年ごとの変化に合わせて動かす（人口は比、割合は差）。
  間の年（2026〜2029年など）は埋めない。
- 国連の高位・低位の年齢別のファイルは 230MB あり、取り込まない。アメリカは3本のシナリオで中位推計を共通に使う
  （packages/engine/src/scenario/DESIGN.md）。
"""

from __future__ import annotations

import csv
import gzip
import io
from dataclasses import dataclass

import openpyxl

from .common import PREFECTURES, Downloaded, Series, download, places_in, round_value, source_ref

IPSS_NATIONAL = "jp-ipss-population-projection-2023"
IPSS_REGIONAL = "jp-ipss-regional-projection-2023"
UN_WPP = "un-wpp-2024"

IPSS_NATIONAL_BASE = "https://www.ipss.go.jp/pp-zenkoku/j/zenkoku2023/db_zenkoku2023/s_tables/"
IPSS_REGIONAL_URL = (
    "https://www.ipss.go.jp/pp-shicyoson/j/shicyoson23/3kekka/Municipalities/{pref}.xlsx"
)
WPP_BASE = (
    "https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/"
)
WPP_INDICATORS = "WPP2024_Demographic_Indicators_Medium.csv.gz"
WPP_AGE = "WPP2024_PopulationByAge5GroupSex_Medium.csv.gz"

# 出生の仮定（死亡はいずれも中位）。表の番号は結果表一覧（総人口）の番号
VARIANTS = {"medium": ("1-1", "中位"), "high": ("2-1", "高位"), "low": ("3-1", "低位")}
VARIANT_LABELS = {"medium": "出生中位・死亡中位", "high": "出生高位・死亡中位", "low": "出生低位・死亡中位"}

LAST_YEAR = 2100  # 書き出す最後の年（ゲームの上限。D4）
IPSS_MAIN_LAST_YEAR = 2070  # 社人研の推計の本体の最後の年。これより後は長期参考推計（2071〜2120年）


@dataclass
class ProjectionSeries:
    """ProjectionSeriesSchema（packages/schema/src/projection.ts）と同じ形。"""

    base_indicator: str
    variant: str
    series: Series
    kinds: dict[int, str]

    def to_json(self) -> dict[str, object]:
        body = self.series.to_json()
        body["points"] = [
            {"year": year, "value": value, "kind": self.kinds[year]}
            for year, value in self.series.points
        ]
        return {"baseIndicator": self.base_indicator, "variant": self.variant, "series": body}


def _xlsx_rows(body: bytes, sheet: str | None = None) -> list[tuple[object, ...]]:
    book = openpyxl.load_workbook(io.BytesIO(body), read_only=True, data_only=True)
    ws = book[sheet] if sheet is not None else book.worksheets[0]
    return [tuple(row) for row in ws.iter_rows(values_only=True)]


def _expect(body: bytes, words: tuple[str, ...]) -> None:
    text = "".join(
        str(cell) for row in _xlsx_rows(body) for cell in row if cell is not None
    ).replace("　", "")
    for word in words:
        if word not in text:
            raise ValueError(f"想定した表ではありません（「{word}」がありません）")


def _projection(
    base: str,
    variant: str,
    place: str,
    title: str,
    unit: str,
    aggregation: str,
    reference_date: str | None,
    values: dict[int, float],
    kinds: dict[int, str],
    sources: list[dict[str, str]],
    note: str,
) -> ProjectionSeries:
    points = sorted(values.items())
    return ProjectionSeries(
        base_indicator=base,
        variant=variant,
        series=Series(
            id=f"{base}.proj_{variant}",
            place=place,
            title=title,
            unit=unit,
            period="calendar_year",
            aggregation=aggregation,
            price_basis={"kind": "not_applicable"},
            points=points,
            sources=sources,
            reference_date=reference_date,
            note=note,
        ),
        kinds=kinds,
    )


# ---------------------------------------------------------------------------
# 日本（全国）
# ---------------------------------------------------------------------------


def _three_age_groups(body: bytes, first: int, last: int) -> dict[int, tuple[float, ...]]:
    """総数・0〜14歳・15〜64歳・65歳以上（千人）の表を、年ごとに読む。"""
    rows: dict[int, tuple[float, ...]] = {}
    for row in _xlsx_rows(body):
        cells = [cell for cell in row if cell is not None]
        # 「令和 2」などの和暦の列の次に西暦、総数・0〜14歳・15〜64歳・65歳以上（千人）
        if len(cells) >= 6 and isinstance(cells[1], int) and first <= cells[1] <= last:
            total, young, working, old = (float(value) for value in cells[2:6])
            if abs(young + working + old - total) > 1:
                raise ValueError(f"{cells[1]}年の年齢3区分の合計が総数と合いません")
            rows[cells[1]] = (total, young, working, old)
    if sorted(rows) != list(range(first, last + 1)):
        raise ValueError(f"{first}〜{last}年の表の年がそろっていません（{len(rows)}年分）")
    return rows


def _national_population(
    variant: str,
) -> tuple[Downloaded, Downloaded, dict[int, tuple[float, ...]]]:
    """推計の本体（2020〜2070年）と、長期参考推計（2071年〜）。"""
    table, label = VARIANTS[variant]
    words = ("年齢3区分", f"出生{label}(死亡中位)")
    main = download(
        f"{IPSS_NATIONAL_BASE}{table}.xlsx",
        IPSS_NATIONAL,
        f"{table}.xlsx",
        validate=lambda body: _expect(body, words),
    )
    reference = download(
        f"{IPSS_NATIONAL_BASE}s{table}.xlsx",
        IPSS_NATIONAL,
        f"s{table}.xlsx",
        validate=lambda body: _expect(body, words),
    )
    rows = _three_age_groups(main.body, 2020, IPSS_MAIN_LAST_YEAR)
    rows |= _three_age_groups(reference.body, IPSS_MAIN_LAST_YEAR + 1, LAST_YEAR)
    return main, reference, rows


def _national_tfr() -> tuple[Downloaded, dict[str, dict[int, float]]]:
    downloaded = download(
        f"{IPSS_NATIONAL_BASE}ATable1.xlsx",
        IPSS_NATIONAL,
        "ATable1.xlsx",
        validate=lambda body: _expect(body, ("合計特殊出生率の推移",)),
    )
    out: dict[str, dict[int, float]] = {"medium": {}, "high": {}, "low": {}}
    for row in _xlsx_rows(downloaded.body):
        cells = [cell for cell in row if cell is not None]
        if len(cells) >= 5 and isinstance(cells[1], int) and 2021 <= cells[1] <= IPSS_MAIN_LAST_YEAR:
            out["medium"][cells[1]] = float(cells[2])
            out["high"][cells[1]] = float(cells[3])
            out["low"][cells[1]] = float(cells[4])
    # 長期参考推計は2071年以降の出生率を2070年の値で一定とする仮定
    for values in out.values():
        for year in range(IPSS_MAIN_LAST_YEAR + 1, LAST_YEAR + 1):
            values[year] = values[IPSS_MAIN_LAST_YEAR]
    return downloaded, out


def _national_kinds(years: list[int]) -> dict[int, str]:
    return {year: "projection" if year <= IPSS_MAIN_LAST_YEAR else "extrapolation" for year in years}


def build_japan() -> list[ProjectionSeries]:
    """日本の総人口・高齢化率・生産年齢人口の割合・合計特殊出生率（3本の推計）。"""
    tfr_file, tfr = _national_tfr()
    out: list[ProjectionSeries] = []
    for variant in VARIANTS:
        downloaded, reference, rows = _national_population(variant)
        table = VARIANTS[variant][0]
        label = VARIANT_LABELS[variant]
        locator = f"表{table} 総数，年齢3区分別総人口及び年齢構造係数：{label}推計"
        ref = [
            source_ref(IPSS_NATIONAL, downloaded, locator),
            source_ref(IPSS_NATIONAL, reference, f"参考{locator}（長期参考推計、2071〜2100年）"),
        ]
        years = [year for year in rows if year >= 2021]
        kinds = _national_kinds(years)
        note = (
            f"国立社会保障・人口問題研究所の令和5年推計（{label}）。各年10月1日現在、外国人を含む総人口。"
            "2021年以降が推計（2020年は国勢調査の実績で、ここには入れない）。"
            "2071年以降は、仮定を2070年の値で一定にして延ばした長期参考推計（extrapolation）。"
        )
        out.append(
            _projection(
                "jp.population", variant, "JP", f"日本の総人口（将来推計・{label}）", "人",
                "point_in_time", "10-01",
                {year: rows[year][0] * 1000 for year in years}, kinds, ref, note,
            )
        )
        # 割合は人口（千人）から計算する（表の割合は小数1桁に丸めてあるため）
        out.append(
            _projection(
                "jp.aging_rate", variant, "JP", f"日本の高齢化率（将来推計・{label}）", "%",
                "point_in_time", "10-01",
                {year: round_value(rows[year][3] / rows[year][0] * 100, 3) for year in years},
                kinds, ref, note + "割合は表の人口（千人）から計算した。",
            )
        )
        out.append(
            _projection(
                "jp.working_age_share", variant, "JP",
                f"日本の生産年齢人口（15～64歳）の割合（将来推計・{label}）", "%",
                "point_in_time", "10-01",
                {year: round_value(rows[year][2] / rows[year][0] * 100, 3) for year in years},
                kinds, ref, note + "割合は表の人口（千人）から計算した。",
            )
        )
        tfr_years = sorted(tfr[variant])
        out.append(
            _projection(
                "jp.total_fertility_rate", variant, "JP",
                f"日本の合計特殊出生率（将来推計・{label}）", "人（女性1人あたり）",
                "annual_flow", None,
                {year: round_value(tfr[variant][year], 4) for year in tfr_years},
                _national_kinds(tfr_years),
                [source_ref(IPSS_NATIONAL, tfr_file, "表1 合計特殊出生率の推移：出生中位・高位・低位（死亡中位）推計")],
                f"国立社会保障・人口問題研究所の令和5年推計（{label}）。日本における外国人女性の出生を含む率。"
                "2071年以降は、長期参考推計の仮定のとおり2070年の値で一定（extrapolation）。",
            )
        )
    return out


# ---------------------------------------------------------------------------
# 市区町村（地域別推計）
# ---------------------------------------------------------------------------

REGIONAL_YEARS = (2025, 2030, 2035, 2040, 2045, 2050)
TREND_YEARS = (2055, 2060)  # 2045〜2050年の変化が続くとして延ばす年
NATIONAL_YEARS = tuple(range(2065, LAST_YEAR + 1, 5))  # 全国の推計の変化に合わせて延ばす年
EXTRAPOLATED_YEARS = (*TREND_YEARS, *NATIONAL_YEARS)


def _regional_sheet(body: bytes, code: str) -> dict[int, tuple[float, float, float, float]]:
    """男女計の総数・0〜14歳・15〜64歳・65歳以上（人）を5年ごとに。"""
    book = openpyxl.load_workbook(io.BytesIO(body), read_only=True, data_only=True)
    sheet = next((ws for ws in book.worksheets if ws.title.startswith(f"{code.lstrip('0')}_")), None)  # 北海道〜栃木県は先頭の0がない
    if sheet is None:
        raise ValueError(f"地域別推計に {code} のシートがありません")
    rows = [tuple(row) for row in sheet.iter_rows(values_only=True)]
    header = next(row for row in rows if row and row[0] == "男女計")
    years = [int(str(cell).removesuffix("年")) for cell in header[1:8]]
    if tuple(years) != (2020, *REGIONAL_YEARS):
        raise ValueError(f"地域別推計の年の列が想定と違います: {years}")
    groups: dict[str, list[float]] = {}
    for row in rows:
        if row and isinstance(row[0], str) and isinstance(row[1], (int, float)):
            groups.setdefault(row[0], [float(cell) for cell in row[1:8]])  # type: ignore[arg-type]
    young_keys = ("0～4歳", "5～9歳", "10～14歳")
    old_keys = tuple(key for key in groups if _age_from(key) >= 65)
    working_keys = tuple(key for key in groups if 15 <= _age_from(key) <= 60)
    out: dict[int, tuple[float, float, float, float]] = {}
    for index, year in enumerate(years):
        total = groups["総数"][index]
        young = sum(groups[key][index] for key in young_keys)
        working = sum(groups[key][index] for key in working_keys)
        old = sum(groups[key][index] for key in old_keys)
        if abs(young + working + old - total) > 0.5:
            raise ValueError(f"{code} {year}年の年齢の合計が総数と合いません")
        out[year] = (total, young, working, old)
    return out


def _age_from(label: str) -> int:
    """「15～19歳」「90歳以上」の最初の年齢。"""
    head = label.split("～")[0].removesuffix("歳以上").removesuffix("歳")
    return int(head) if head.isdigit() else -1


def build_regions() -> list[ProjectionSeries]:
    return [series for pref in PREFECTURES for series in _build_prefecture(pref)]


def _build_prefecture(pref: str) -> list[ProjectionSeries]:
    out: list[ProjectionSeries] = []
    downloaded = download(
        IPSS_REGIONAL_URL.format(pref=pref),
        IPSS_REGIONAL,
        f"{pref}.xlsx",
        validate=lambda body: _expect(body, ("将来の男女5歳階級別推計人口",)),
    )
    national = _national_population("medium")[2]

    def national_share(column: int, year: int) -> float:
        return national[year][column] / national[year][0] * 100

    for place, name in places_in(pref).items():
        code = place.removeprefix("JP-")
        rows = _regional_sheet(downloaded.body, code)
        ref = [source_ref(IPSS_REGIONAL, downloaded, f"男女・年齢（5歳）階級別の推計結果（{PREFECTURES[pref]}、{pref}.xlsx）シート {code.lstrip('0')}_{name}")]
        kinds = {year: "projection" for year in REGIONAL_YEARS} | {
            year: "extrapolation" for year in EXTRAPOLATED_YEARS
        }
        note = (
            "国立社会保障・人口問題研究所の地域別推計（令和5年推計、出生中位・死亡中位にあたる1本）。各年10月1日現在。"
            "2050年までの5年ごとの推計。2055年からは推計の期間外（extrapolation）で、2055・2060年は2045〜2050年の"
            "変化が続くとして、2065年からは全国の推計（出生中位）と同じだけ変わるとして延ばした値。"
        )
        population = {year: rows[year][0] for year in REGIONAL_YEARS}
        growth = population[2050] / population[2045]
        population[2055] = round(population[2050] * growth)
        population[2060] = round(population[2055] * growth)
        for year in NATIONAL_YEARS:
            population[year] = round(population[year - 5] * national[year][0] / national[year - 5][0])
        out.append(
            _projection(
                f"{place.lower()}.population", "medium", place, f"{name}の人口（将来推計）", "人",
                "point_in_time", "10-01", population, kinds, ref, note,
            )
        )
        shares = {
            "aging_rate": (3, f"{name}の高齢化率（将来推計）"),
            "working_age_share": (2, f"{name}の生産年齢人口（15～64歳）の割合（将来推計）"),
            "child_population_share": (1, f"{name}の年少人口（15歳未満）の割合（将来推計）"),
        }
        for key, (column, title) in shares.items():
            values = {
                year: round_value(rows[year][column] / rows[year][0] * 100, 2) for year in REGIONAL_YEARS
            }
            step = values[2050] - values[2045]
            values[2055] = round_value(values[2050] + step, 2)
            values[2060] = round_value(values[2055] + step, 2)
            for year in NATIONAL_YEARS:
                change = national_share(column, year) - national_share(column, year - 5)
                values[year] = round_value(values[year - 5] + change, 2)
            out.append(
                _projection(
                    f"{place.lower()}.{key}", "medium", place, title, "%",
                    "point_in_time", "10-01", values, kinds, ref,
                    note + "割合は推計人口から計算した（延ばした年は割合の差を足した）。",
                )
            )
    return out


# ---------------------------------------------------------------------------
# アメリカ・中国・韓国・ドイツ（国連 WPP 2024）
# ---------------------------------------------------------------------------


# 場所コード → (ISO3、WPP での国の名前、日本語の名前)。中国は香港・マカオ・台湾をふくまない（別の行）
WPP_COUNTRIES = {
    "US": ("USA", "United States of America", "アメリカ"),
    "CN": ("CHN", "China", "中国"),
    "KR": ("KOR", "Republic of Korea", "韓国"),
    "DE": ("DEU", "Germany", "ドイツ"),
}


def _wpp_rows(filename: str) -> tuple[Downloaded, dict[str, list[dict[str, str]]]]:
    """中位推計の行を、ISO3 ごとに返す。"""
    downloaded = download(f"{WPP_BASE}{filename}", UN_WPP, filename, timeout=900)
    text = gzip.decompress(downloaded.body).decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(text))
    rows: dict[str, list[dict[str, str]]] = {iso3: [] for iso3, _, _ in WPP_COUNTRIES.values()}
    for row in reader:
        if row.get("ISO3_code") in rows and row.get("Variant") == "Medium":
            rows[row["ISO3_code"]].append(row)
    for iso3, name, _ in WPP_COUNTRIES.values():
        if not rows[iso3] or any(row["Location"] != name for row in rows[iso3]):
            raise ValueError(f"{filename} に {name}（{iso3}）の中位推計の行がありません")
    return downloaded, rows


WPP_FIRST_PROJECTION_YEAR = 2024  # WPP 2024 は2023年までが推計の基礎になった実績の推定、2024年からが推計


def build_un() -> list[ProjectionSeries]:
    """アメリカ・中国・韓国・ドイツの、国連の中位推計。"""
    indicators_file, indicators = _wpp_rows(WPP_INDICATORS)
    age_file, ages = _wpp_rows(WPP_AGE)
    return [
        projection
        for place, (iso3, _, _) in WPP_COUNTRIES.items()
        for projection in _un_country(place, indicators_file, indicators[iso3], age_file, ages[iso3])
    ]


def _un_country(
    place: str,
    indicators_file: Downloaded,
    indicators: list[dict[str, str]],
    age_file: Downloaded,
    ages: list[dict[str, str]],
) -> list[ProjectionSeries]:
    _, location, name = WPP_COUNTRIES[place]
    prefix = place.lower()
    years = range(WPP_FIRST_PROJECTION_YEAR, LAST_YEAR + 1)
    by_year = {int(row["Time"]): row for row in indicators}
    population = {year: float(by_year[year]["TPopulation1July"]) * 1000 for year in years}
    tfr = {year: round_value(float(by_year[year]["TFR"]), 4) for year in years}
    groups: dict[int, list[float]] = {year: [0.0, 0.0, 0.0] for year in years}
    for row in ages:
        year = int(row["Time"])
        if year not in groups:
            continue
        start = int(row["AgeGrpStart"])
        index = 0 if start < 15 else 1 if start < 65 else 2
        groups[year][index] += float(row["PopTotal"])
    kinds = {year: "projection" for year in years}
    note = "国連「World Population Prospects 2024」の中位推計（Medium variant）。各年7月1日現在。"
    pop_ref = [source_ref(UN_WPP, indicators_file, f"{WPP_INDICATORS}（Location: {location}、Variant: Medium、TPopulation1July）")]
    age_ref = [source_ref(UN_WPP, age_file, f"{WPP_AGE}（{location}、Medium、PopTotal を年齢で合計）")]
    share = lambda year, index: round_value(groups[year][index] / sum(groups[year]) * 100, 3)  # noqa: E731
    return [
        _projection(f"{prefix}.population", "medium", place, f"{name}の総人口（将来推計・中位）", "人",
                    "point_in_time", "07-01", {year: round(population[year]) for year in years},
                    kinds, pop_ref, note),
        _projection(f"{prefix}.aging_rate", "medium", place, f"{name}の高齢化率（将来推計・中位）", "%",
                    "point_in_time", "07-01", {year: share(year, 2) for year in years},
                    kinds, age_ref, note + "割合は年齢5歳階級別の人口から計算した。"),
        _projection(f"{prefix}.working_age_share", "medium", place,
                    f"{name}の生産年齢人口（15～64歳）の割合（将来推計・中位）", "%",
                    "point_in_time", "07-01", {year: share(year, 1) for year in years},
                    kinds, age_ref, note + "割合は年齢5歳階級別の人口から計算した。"),
        _projection(f"{prefix}.total_fertility_rate", "medium", place, f"{name}の合計特殊出生率（将来推計・中位）",
                    "人（女性1人あたり）", "annual_flow", None, tfr, kinds,
                    [source_ref(UN_WPP, indicators_file, f"{WPP_INDICATORS}（{location}、Medium、TFR）")],
                    note),
    ]

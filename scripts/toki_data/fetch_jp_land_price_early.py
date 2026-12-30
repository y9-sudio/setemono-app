"""1983年より前の住宅地の平均価格を、市や県が公開している表から作る（P18）。

国土数値情報（fetch_jp_ksj_land_price.py）の地価は1983年からしかない。それより前は、次の表にある市だけ。

- 名古屋市：市の「地価公示 用途別平均価格の推移」の住宅地（1980年〜、各年1月1日）
- 横浜市・川崎市・相模原市：神奈川県の「神奈川県地価調査 住宅地の平均価格の推移」（1974年〜、各年7月1日）

どちらも、その年にあった標準地（基準地）全部の平均で、2025年に残っている標準地だけの平均である1983年からの指標とは
調べた地点が違う。神奈川県の地価調査は調べる日も違う。そのため同じ系列にはつながず、別の指標
residential_land_price_before_1983 にする。住宅購入の計算にも使わない。
"""

from __future__ import annotations

import re

from .census_age_books import NAGOYA
from .common import HOME_PLACES, Series, download, era_to_year, make_points, source_ref
from .tables import _sheet_rows, _text

KANAGAWA = "jp-kanagawa-land-price-survey"
FIRST_YEAR = 1974
LAST_YEAR = 1982  # 1983年からは国土数値情報の指標がある

NAGOYA_URL = "https://www.city.nagoya.jp/_res/projects/default_project/_page_/001/004/009/r8tikasuii1.xls"
KANAGAWA_URL = (
    "https://catalog.opendata.pref.kanagawa.jp/dataset/b4858e73-c595-4937-9c7d-004fc03945f9/resource/"
    "76543b1d-2e3b-4b4d-9c58-0b1021677f80/download/suii_kakaku_j.xlsx"
)
KANAGAWA_ROWS = {"JP-14100": "横浜市計", "JP-14130": "川崎市計", "JP-14150": "相模原市"}

Values = dict[int, float]


def _series(place: str, values: Values, date: str, source: dict[str, str], how: str) -> Series:
    years = {year: value for year, value in values.items() if FIRST_YEAR <= year <= LAST_YEAR}
    points, missing = make_points(years, year_from=min(years), year_to=LAST_YEAR)
    if missing:
        raise ValueError(f"{place} の1983年より前の地価に、値のない年があります: {missing}")
    return Series(
        id=f"{place.lower()}.residential_land_price_before_1983",
        place=place,
        title=f"{HOME_PLACES[place]}の住宅地の平均価格（1983年より前）",
        unit="円/m²",
        period="calendar_year",
        aggregation="point_in_time",
        reference_date=date,
        price_basis={"kind": "nominal"},
        points=points,
        sources=[source],
        note=f"{how}1983年からの地価の指標は、2025年に残っている標準地だけの平均で、調べた地点が違うので、"
        "別の指標にしている（1983年の値の差は5%くらいまで）。住宅購入の計算には使わない。",
    )


def _nagoya() -> Series:
    got = download(NAGOYA_URL, NAGOYA, "land_price.xls")
    rows = _sheet_rows(got.body, "住宅地")
    header = next(row for row in rows if 1980.0 in row and 1983.0 in row)
    row = next(row for row in rows if "名古屋市" in [_text(cell) for cell in row[:3]])
    values = {
        int(year): value
        for year, value in zip(header, row, strict=True)
        if isinstance(year, float) and year >= 1980 and isinstance(value, float)
    }
    return _series(
        "JP-23100",
        values,
        "01-01",
        source_ref(NAGOYA, got, "地価公示 用途別平均価格の推移の住宅地、名古屋市"),
        "名古屋市が公開している地価公示（各年1月1日）の住宅地の平均価格。",
    )


def _kanagawa() -> list[Series]:
    got = download(KANAGAWA_URL, KANAGAWA, "suii_kakaku_j.xlsx")
    rows = _sheet_rows(got.body)
    if not any("千円" in _text(cell) for row in rows[:8] for cell in row):
        raise ValueError("神奈川県地価調査の表に単位（千円）の表記がありません")
    ref = source_ref(KANAGAWA, got, "住宅地の市区町村別の平均価格の推移")
    header = next(row for row in rows if any(_text(cell).startswith("昭和49年") for cell in row))
    out = []
    for place, label in KANAGAWA_ROWS.items():
        # 表は年代ごとに分かれていて、同じ市の行が何度も出る。最初（1974〜1983年）の行を使う
        row = next(row for row in rows[rows.index(header) :] if any(_text(cell) == label for cell in row))
        values = {}
        for heading, value in zip(header, row, strict=True):
            date = re.match(r"昭和(\d+)年", _text(heading))
            if date and value not in (None, ""):
                values[era_to_year("昭和", int(date[1]))] = float(round(float(value) * 1000))
        out.append(
            _series(
                place,
                values,
                "07-01",
                ref,
                "神奈川県地価調査（各年7月1日、都道府県が行う調査）の住宅地の平均価格。もとの表は千円/m²。",
            )
        )
    return out


def build() -> list[Series]:
    return [_nagoya(), *_kanagawa()]

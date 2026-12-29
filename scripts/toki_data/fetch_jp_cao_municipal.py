"""内閣府「選択する未来」委員会の「市区町村別の経済関係データ」から、市区町村の小売販売額を作る（P3）。

file06.xls「小売販売額」：経済産業省「商業統計調査」の小売業年間商品販売額（百万円、名目、消費税を含む）を、
2014年4月時点の市区町村の区域で、1974〜2007年の調査年ごとに並べたもの。

内閣府のウェブサイトのファイルのダウンロード URL から取る（e-Gov データポータルにも同じファイルが
「市区町村別の経済関係データ」として登録されている）。スクレイピングはしない。
"""

from __future__ import annotations

import xlrd

from .common import (
    HOME_PLACES,
    PREFECTURES,
    Series,
    download,
    make_points,
    prefecture_code,
    source_ref,
)

SOURCE_ID = "jp-cao-municipal-economy-data"
URL = "https://www5.cao.go.jp/keizai-shimon/kaigi/special/future/keizai-jinkou_data/file06.xls"
SHEET = "小売販売額"

# 対象の市区町村（場所コード → 全国地方公共団体コード（6桁、検査数字つき））
CODES = {
    "JP-28214": "282146",
    "JP-28202": "282022",
    "JP-28204": "282049",
    "JP-28206": "282065",
    "JP-28207": "282073",
    "JP-28217": "282171",
    "JP-28219": "282197",
    "JP-28301": "283011",
    "JP-28100": "281000",
    "JP-27100": "271004",
    "JP-27203": "272035",
    "JP-27204": "272043",
    "JP-27205": "272051",
    "JP-27207": "272078",
    "JP-27211": "272116",
    "JP-27220": "272205",
    "JP-27224": "272248",
    "JP-27301": "273015",
    "JP-27321": "273210",
    "JP-27322": "273228",
    "JP-26100": "261009",
}
MUNICIPALITIES = {
    place: (code, f"{PREFECTURES[prefecture_code(place)]} {HOME_PLACES[place]}")
    for place, code in CODES.items()
}


def build() -> list[Series]:
    got = download(URL, SOURCE_ID, "file06.xls")
    sheet = xlrd.open_workbook(file_contents=got.body).sheet_by_name(SHEET)
    header_row = next(
        r for r in range(sheet.nrows) if str(sheet.cell_value(r, 0)).strip() == "市区町村名"
    )
    if "百万円" not in str(sheet.cell_value(header_row - 1, 2)):
        raise ValueError("単位（百万円）の表記が見つかりません")
    if "商業統計" not in " ".join(str(sheet.cell_value(r, 0)) for r in range(header_row)):
        raise ValueError("出典（商業統計）の表記が見つかりません")
    years = {
        c: int(str(sheet.cell_value(header_row, c)).removesuffix("年"))
        for c in range(2, sheet.ncols)
        if str(sheet.cell_value(header_row, c)).endswith("年")
    }

    out: list[Series] = []
    for place, (code, name) in MUNICIPALITIES.items():
        row = next(r for r in range(header_row + 1, sheet.nrows) if sheet.cell_value(r, 1) == code)
        if str(sheet.cell_value(row, 0)).strip() != name:
            raise ValueError(f"{code} の行の名前が {name} ではありません: {sheet.cell_value(row, 0)}")
        values = {
            year: float(sheet.cell_value(row, c))
            for c, year in years.items()
            if isinstance(sheet.cell_value(row, c), float)
        }
        points, missing = make_points(values)
        survey_years = "・".join(str(year) for year, _ in points)
        out.append(
            Series(
                id=f"{place.lower()}.retail_sales",
                place=place,
                title=f"{HOME_PLACES[place]}の小売業の年間商品販売額",
                unit="百万円",
                period="calendar_year",
                aggregation="annual_flow",
                price_basis={"kind": "nominal"},
                points=points,
                sources=[source_ref(SOURCE_ID, got, f"file06.xls「{SHEET}」市区町村コード {code}")],
                note="経済産業省「商業統計調査」の小売業年間商品販売額（消費税を含む）。調査のある年だけ"
                f"（{survey_years}年）の値で、年は調査の年を表す（販売額の対象期間は元の調査の定義による）。"
                "2014年4月時点の市区町村の区域。",
                missing_years=missing,
            )
        )
    return out

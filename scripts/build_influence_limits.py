"""主人公が街を動かせる範囲の上限（D8・ルール5）を、近くの市どうしの実際の差から計算する。

使い方（リポジトリのルートで。先に build_indicators.py と build_place_tables.py を実行しておく）:
    .venv/bin/python scripts/build_influence_limits.py            # 保存済みの生データがあればそれを使う
    .venv/bin/python scripts/build_influence_limits.py --refresh  # すべて取り直す

出力：data/regions/<地域>/influence_limits.json（舞台に選べる市ごと。形は packages/schema の InfluenceLimitsSchema）

考え方：
- 兵庫県の市町は阪神間の市どうし、大阪府の市町は北摂の市どうしで比べる（P13）。京都市は、
  京都府の南部の市どうしで比べる（P15）。ほかの都道県は、同じ県（数がたりなければ、となりの県も合わせる）の市どうしで
  比べる（P16）。町と政令指定都市は、人口の規模が大きく違うので比べる市には入れず、同じ府県の
  市の上限を使う。
- 同じ地域にあって景気や国の制度をほぼ共有する市どうしでも、人口や地価の伸びには差がある。
  主人公が市長になって力を入れ続けても、その差を超えては街を動かせないことにする。
- 1年の上限（annual）＝ 約10年ごとの期間で、市ごとの年あたりの伸びの標準偏差を求め、一番大きい期間の値。
- 累計の上限（cumulative）＝ 一番長い期間で、市の平均からプラス側に一番大きく離れた市の差。
- 割合の指標（年齢3区分）は、伸び率のかわりに変化の幅（ポイント）で同じ計算をする。
- 差の原因は、市の政策だけでなく地形・鉄道・国の開発なども含む。だから「政策の効果」ではなく「上限」に使う。
- 人口の伸びが、どれか1つの期間で年3%を超えた市は、ほかの市と性質が違うので平均にも差にも入れない（三田市）。
"""

from __future__ import annotations

import argparse
import io
import json
import pathlib
import re
import statistics
import sys
import unicodedata
from dataclasses import dataclass

import openpyxl
import xlrd

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from toki_data import common, fetch_jp_cao_municipal, fetch_jp_census_municipal  # noqa: E402

LAND_TABLE = (
    common.ROOT / "data" / "countries" / "jp" / "place_tables" / "residential_land_price_by_municipality.json"
)


@dataclass(frozen=True)
class Group:
    """上限を計算するための、比べる市の組。"""

    label: str
    cities: dict[str, str]  # 行政区域コード → 名前


# 都道府県コード → 比べる市
GROUPS = {
    "28": Group(
        "阪神間",
        {
            "28202": "尼崎市",
            "28204": "西宮市",
            "28206": "芦屋市",
            "28207": "伊丹市",
            "28214": "宝塚市",
            "28217": "川西市",
            "28219": "三田市",
        },
    ),
    "27": Group(
        "北摂",
        {
            "27203": "豊中市",
            "27204": "池田市",
            "27205": "吹田市",
            "27207": "高槻市",
            "27211": "茨木市",
            "27220": "箕面市",
            "27224": "摂津市",
        },
    ),
    "26": Group(
        "京都府南部",  # 向日市（地価が1986年から）・八幡市（小売が1976年から）・京田辺市（1997年に市になった）は、値のない年があるので入れない
        {
            "26204": "宇治市",
            "26206": "亀岡市",
            "26207": "城陽市",
            "26209": "長岡京市",
        },
    ),
    # P16：全国に足した市区町。人口3万〜50万の市のうち、1974〜2007年の小売と1985〜2025年の地価がそろい、2002年より後に
    # 合併していない（内閣府の2014年の区域の販売額と、その当時の販売額が同じ）市を、すべて入れる
    # 滋賀県と京都府南部：滋賀県だけでは3市しか残らないので、となりの京都府南部の市と合わせる
    **dict.fromkeys(
        ("25",),
        Group(
            "滋賀県と京都府南部",
            {
                "25202": "彦根市",
                "25206": "草津市",
                "25207": "守山市",
                "26204": "宇治市",
                "26206": "亀岡市",
                "26207": "城陽市",
                "26209": "長岡京市",
            },
        ),
    ),
    **dict.fromkeys(
        ("29",),
        Group(
            "奈良県",
            {
                "29202": "大和高田市",
                "29203": "大和郡山市",
                "29204": "天理市",
                "29205": "橿原市",
                "29206": "桜井市",
                "29209": "生駒市",
            },
        ),
    ),
    # 和歌山市と大阪府南部：和歌山県では和歌山市のほかに残る市が小さいので、となりの大阪府南部の市と合わせる
    **dict.fromkeys(
        ("30",),
        Group(
            "和歌山市と大阪府南部",
            {
                "30201": "和歌山市",
                "27202": "岸和田市",
                "27208": "貝塚市",
                "27213": "泉佐野市",
                "27219": "和泉市",
                "27228": "泉南市",
            },
        ),
    ),
    # 北関東：3つの県のどれも、1県だけでは数がたりない
    **dict.fromkeys(
        ("08", "09", "10",),
        Group(
            "北関東",
            {
                "08207": "結城市",
                "08208": "龍ケ崎市",
                "09202": "足利市",
                "09208": "小山市",
                "09211": "矢板市",
                "10207": "館林市",
            },
        ),
    ),
    **dict.fromkeys(
        ("11",),
        Group(
            "埼玉県",
            {
                "11201": "川越市",
                "11208": "所沢市",
                "11212": "東松山市",
                "11215": "狭山市",
                "11216": "羽生市",
                "11219": "上尾市",
                "11221": "草加市",
                "11222": "越谷市",
                "11223": "蕨市",
                "11224": "戸田市",
                "11225": "入間市",
                "11227": "朝霞市",
                "11228": "志木市",
                "11229": "和光市",
                "11230": "新座市",
                "11231": "桶川市",
                "11233": "北本市",
                "11234": "八潮市",
                "11235": "富士見市",
                "11238": "蓮田市",
            },
        ),
    ),
    **dict.fromkeys(
        ("12",),
        Group(
            "千葉県",
            {
                "12202": "銚子市",
                "12203": "市川市",
                "12206": "木更津市",
                "12207": "松戸市",
                "12212": "佐倉市",
                "12213": "東金市",
                "12216": "習志野市",
                "12219": "市原市",
                "12220": "流山市",
                "12221": "八千代市",
                "12222": "我孫子市",
                "12224": "鎌ケ谷市",
                "12225": "君津市",
                "12226": "富津市",
            },
        ),
    ),
    # 東京都多摩地域：特別区は市と役割が違うので入れない
    **dict.fromkeys(
        ("13",),
        Group(
            "東京都多摩地域",
            {
                "13202": "立川市",
                "13203": "武蔵野市",
                "13204": "三鷹市",
                "13205": "青梅市",
                "13206": "府中市",
                "13207": "昭島市",
                "13208": "調布市",
                "13209": "町田市",
                "13210": "小金井市",
                "13211": "小平市",
                "13212": "日野市",
                "13213": "東村山市",
                "13214": "国分寺市",
                "13215": "国立市",
                "13218": "福生市",
                "13219": "狛江市",
                "13220": "東大和市",
                "13221": "清瀬市",
                "13222": "東久留米市",
                "13223": "武蔵村山市",
                "13224": "多摩市",
                "13225": "稲城市",
            },
        ),
    ),
    **dict.fromkeys(
        ("14",),
        Group(
            "神奈川県",
            {
                "14201": "横須賀市",
                "14203": "平塚市",
                "14204": "鎌倉市",
                "14205": "藤沢市",
                "14206": "小田原市",
                "14207": "茅ヶ崎市",
                "14210": "三浦市",
                "14211": "秦野市",
                "14212": "厚木市",
                "14213": "大和市",
                "14214": "伊勢原市",
            },
        ),
    ),
    # 宮城県と新潟県：どちらの県も、1県だけでは2〜3市しか残らない
    **dict.fromkeys(
        ("04", "15",),
        Group(
            "宮城県と新潟県",
            {
                "04203": "塩竈市",
                "04207": "名取市",
                "04209": "多賀城市",
                "15208": "小千谷市",
                "15211": "見附市",
            },
        ),
    ),
    # 静岡県東部：中部と西部の市は、多くが2002年より後に合併した
    **dict.fromkeys(
        ("22",),
        Group(
            "静岡県東部",
            {
                "22205": "熱海市",
                "22206": "三島市",
                "22208": "伊東市",
                "22215": "御殿場市",
                "22220": "裾野市",
            },
        ),
    ),
    **dict.fromkeys(
        ("23",),
        Group(
            "愛知県",
            {
                "23201": "豊橋市",
                "23202": "岡崎市",
                "23204": "瀬戸市",
                "23205": "半田市",
                "23206": "春日井市",
                "23208": "津島市",
                "23209": "碧南市",
                "23212": "安城市",
                "23214": "蒲郡市",
                "23215": "犬山市",
                "23216": "常滑市",
                "23219": "小牧市",
                "23222": "東海市",
                "23223": "大府市",
                "23224": "知多市",
                "23225": "知立市",
                "23226": "尾張旭市",
                "23227": "高浜市",
                "23228": "岩倉市",
                "23229": "豊明市",
            },
        ),
    ),
    # 山陽と播磨：岡山県と広島県は合併した市が多く、3市しか残らないので、つづきの兵庫県南西部の市と合わせる。竹原市と大竹市は人口3万より小さいが、数がたりないので入れる
    **dict.fromkeys(
        ("33", "34",),
        Group(
            "山陽と播磨",
            {
                "33204": "玉野市",
                "34203": "竹原市",
                "34211": "大竹市",
                "28203": "明石市",
                "28210": "加古川市",
                "28212": "赤穂市",
                "28216": "高砂市",
            },
        ),
    ),
    **dict.fromkeys(
        ("40",),
        Group(
            "福岡県",
            {
                "40202": "大牟田市",
                "40204": "直方市",
                "40211": "筑後市",
                "40213": "行橋市",
                "40215": "中間市",
                "40216": "小郡市",
                "40217": "筑紫野市",
                "40218": "春日市",
                "40219": "大野城市",
            },
        ),
    ),
    # 熊本県水俣市と福岡県：熊本県では水俣市（人口3万より小さい）しか残らないので、となりの福岡県の市と合わせる
    **dict.fromkeys(
        ("43",),
        Group(
            "熊本県水俣市と福岡県",
            {
                "43205": "水俣市",
                "40202": "大牟田市",
                "40204": "直方市",
                "40211": "筑後市",
                "40213": "行橋市",
                "40215": "中間市",
                "40216": "小郡市",
                "40217": "筑紫野市",
                "40218": "春日市",
                "40219": "大野城市",
            },
        ),
    ),
    **dict.fromkeys(
        ("01",),
        Group(
            "北海道",
            {
                "01203": "小樽市",
                "01204": "旭川市",
                "01205": "室蘭市",
                "01207": "帯広市",
                "01211": "網走市",
                "01213": "苫小牧市",
                "01214": "稚内市",
                "01217": "江別市",
                "01224": "千歳市",
                "01225": "滝川市",
                "01230": "登別市",
                "01231": "恵庭市",
                "01233": "伊達市",
            },
        ),
    ),
    **dict.fromkeys(
        ("47",),
        Group(
            "沖縄県",
            {
                "47207": "石垣市",
                "47209": "名護市",
                "47210": "糸満市",
                "47211": "沖縄市",
            },
        ),
    ),
}
OUTLIER_GROWTH = 3.0  # 年あたり%

Values = dict[str, dict[int, float]]
CENSUS_PERIODS = [(1980, 1990), (1990, 2000), (2000, 2010), (2010, 2020)]
RETAIL_PERIODS = [(1974, 1985), (1985, 1994), (1994, 2007)]
LAND_PERIODS = [(1985, 1995), (1995, 2005), (2005, 2015), (2015, 2025)]


def _prefectures(group: Group) -> list[str]:
    return sorted({code[:2] for code in group.cities})


def read_census(group: Group) -> tuple[dict[str, Values], list[dict[str, str]]]:
    """国勢調査の総人口・15歳未満の割合・65歳以上の割合（1980〜2020年）。"""
    found = [_read_census_file(pref, group.cities) for pref in _prefectures(group)]
    values: dict[str, Values] = {}
    for part, _ref in found:
        for key, by_city in part.items():
            values.setdefault(key, {}).update({c: v for c, v in by_city.items() if v})
    return values, [ref for _part, ref in found]


def _read_census_file(pref: str, cities: dict[str, str]) -> tuple[dict[str, Values], dict[str, str]]:
    got = fetch_jp_census_municipal.fetch_file(pref)
    book = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)
    columns = {"population": 4, "child_share": 16, "aging_rate": 18}
    out: dict[str, Values] = {key: {code: {} for code in cities} for key in columns}
    for sheet in book.worksheets:
        if "不詳補完値" in sheet.title:
            continue
        rows = list(sheet.iter_rows(values_only=True))
        header = next(row for row in rows[:12] if row[4] == "総数" and row[5] == "15歳未満")
        if header[16] != "15歳未満" or header[18] != "65歳以上":
            raise ValueError(f"シート {sheet.title} の割合の列が想定と違います")
        for row in rows:
            code = str(row[2]).strip()
            if code not in cities:
                continue
            # 古い年の表は「塚」が互換漢字（U+FA10）なので、正規化してから比べる
            if unicodedata.normalize("NFKC", str(row[3])).strip() != cities[code]:
                raise ValueError(f"{sheet.title} の {code} の名前が違います: {row[3]!r}")
            year = int(str(row[0]).removesuffix("年"))
            for key, column in columns.items():
                out[key][code][year] = float(row[column])
    ref = common.source_ref(
        fetch_jp_census_municipal.SOURCE_ID,
        got,
        f"第6表（{common.PREFECTURES[pref]}、1980〜2020年）の総人口・年齢3区分の割合",
    )
    return out, ref


def read_retail(group: Group) -> tuple[Values, list[dict[str, str]]]:
    cities = group.cities
    got = common.download(
        fetch_jp_cao_municipal.URL, fetch_jp_cao_municipal.SOURCE_ID, "file06.xls"
    )
    sheet = xlrd.open_workbook(file_contents=got.body).sheet_by_name(fetch_jp_cao_municipal.SHEET)
    header_row = next(
        r for r in range(sheet.nrows) if str(sheet.cell_value(r, 0)).strip() == "市区町村名"
    )
    years = {
        c: int(str(sheet.cell_value(header_row, c)).removesuffix("年"))
        for c in range(2, sheet.ncols)
        if str(sheet.cell_value(header_row, c)).endswith("年")
    }
    out: Values = {}
    for r in range(header_row + 1, sheet.nrows):
        code = str(sheet.cell_value(r, 1))[:5]
        if code not in cities:
            continue
        if str(sheet.cell_value(r, 0)).strip() != f"{common.PREFECTURES[code[:2]]} {cities[code]}":
            raise ValueError(f"{code} の名前が違います: {sheet.cell_value(r, 0)}")
        out[code] = {
            year: float(sheet.cell_value(r, c))
            for c, year in years.items()
            if isinstance(sheet.cell_value(r, c), float)
        }
    ref = common.source_ref(
        fetch_jp_cao_municipal.SOURCE_ID,
        got,
        f"file06.xls 小売販売額（{group.label}の各市、1974〜2007年）",
    )
    return out, [ref]


def read_land(group: Group) -> tuple[Values, list[dict[str, str]]]:
    table = json.loads(LAND_TABLE.read_text(encoding="utf-8"))
    out: Values = {}
    for code, name in group.cities.items():
        entry = table["places"][f"JP-{code}"]
        if entry["name"] != name:
            raise ValueError(f"地価の表の {code} の名前が違います: {entry['name']}")
        out[code] = {p["year"]: p["value"] for p in entry["points"] if p["kind"] == "fact"}
    prefectures = [common.PREFECTURES[pref] for pref in _prefectures(group)]
    return out, [s for s in table["sources"] if any(name in s["locator"] for name in prefectures)]


def annual_change(values: dict[int, float], start: int, end: int, ratio: bool) -> float:
    """年あたりの変化。ratio なら伸び率（%）、そうでなければ変化の幅（ポイント）。"""
    if ratio:
        return 100 * ((values[end] / values[start]) ** (1 / (end - start)) - 1)
    return (values[end] - values[start]) / (end - start)


def limit(
    target: str,
    values: Values,
    periods: list[tuple[int, int]],
    cities: dict[str, str],
    ratio: bool,
    refs: list[dict[str, str]],
) -> dict[str, object]:
    spreads = [
        (statistics.pstdev(annual_change(values[c], a, b, ratio) for c in cities), (a, b))
        for a, b in periods
    ]
    annual, annual_period = max(spreads)
    start, end = periods[0][0], periods[-1][1]
    if ratio:
        levels = {c: values[c][end] / values[c][start] for c in cities}
        mean = statistics.geometric_mean(levels.values())
        gaps = {c: 100 * (level / mean - 1) for c, level in levels.items()}
    else:
        changes = {c: values[c][end] - values[c][start] for c in cities}
        mean = statistics.mean(changes.values())
        gaps = {c: change - mean for c, change in changes.items()}
    top = max(gaps, key=lambda c: gaps[c])
    return {
        "target": target,
        "unit": "%" if ratio else "ポイント",
        "annual": common.round_value(annual, 2),
        "annualPeriod": list(annual_period),
        "cumulative": common.round_value(gaps[top], 1),
        "cumulativePeriod": [start, end],
        "cumulativeCity": cities[top],
        "sources": refs,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="保存済みの生データを使わずに取り直す")
    args = parser.parse_args()
    common.set_refresh(args.refresh)
    for pref, group in GROUPS.items():
        shared = _shared(group)
        for place, name in common.places_in(pref).items():
            result = {
                "id": f"{place.lower()}.influence_limits",
                "place": place,
                "title": f"主人公が{name}を動かせる範囲の上限（{group.label}の市どうしの実際の差）",
                **shared,
            }
            text = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
            # 期間 [始まり, 終わり] は1行で書く（整形ツールの書き方に合わせる）
            text = re.sub(r"\[\s+(\d+),\s+(\d+)\s+\]", r"[\1, \2]", text)
            out = common.series_dir(place.lower()) / "influence_limits.json"
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(text, encoding="utf-8", newline="\n")


def _shared(group: Group) -> dict[str, object]:
    """1つの組の上限。どの市町を舞台にしても、同じ府県なら同じ値になる。"""
    census, census_ref = read_census(group)
    retail, retail_ref = read_retail(group)
    land, land_ref = read_land(group)

    population = census["population"]
    top_growth = {
        c: max(annual_change(population[c], a, b, True) for a, b in CENSUS_PERIODS) for c in group.cities
    }
    cities = {c: name for c, name in group.cities.items() if top_growth[c] <= OUTLIER_GROWTH}
    excluded = [
        {
            "place": f"JP-{c}",
            "name": name,
            "reason": f"人口が年{top_growth[c]:.1f}%伸びた期間があり、ほかの市（最大で年"
            f"{max(top_growth[x] for x in cities):.1f}%）と性質が違う",
        }
        for c, name in group.cities.items()
        if c not in cities
    ]
    limits = [
        limit("population", population, CENSUS_PERIODS, cities, True, census_ref),
        limit("retail_sales", retail, RETAIL_PERIODS, cities, True, retail_ref),
        limit("land_price", land, LAND_PERIODS, cities, True, land_ref),
        limit("child_share", census["child_share"], CENSUS_PERIODS, cities, False, census_ref),
        limit("aging_rate", census["aging_rate"], CENSUS_PERIODS, cities, False, census_ref),
    ]
    for item in limits:
        print({k: v for k, v in item.items() if k != "sources"})
    print(list(cities.values()), excluded)
    return {
        "cities": [{"place": f"JP-{c}", "name": name} for c, name in cities.items()],
        "excluded": excluded,
        "limits": limits,
        "note": "annual は、約10年ごとの期間の年あたりの伸び（割合の指標は変化の幅）の市どうしの標準偏差のうち"
        "一番大きい値。cumulative は、一番長い期間で市の平均からプラス側に一番離れた市の差。"
        "差には市の政策のほか、地形・鉄道・震災・国の開発なども含まれるので、政策の効果の大きさではなく上限として使う。",
    }


if __name__ == "__main__":
    main()

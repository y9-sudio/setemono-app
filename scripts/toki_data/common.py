"""取得・整形スクリプトの共通部品（開発時のみ使う。ゲームの実行時には使わない）。

- ダウンロードしたファイルは data/raw/<出典ID>/ に保存し、次からはそれを使う（--refresh で取り直す）。
  data/raw/ は .gitignore 済み。再配布が許されている出典でも、容量と規約の確認が済むまでリポジトリには入れない。
- 取得日（accessedOn）は、ファイルを実際にダウンロードした日を、横に置く .meta.json に記録して使う。
- 出力は data/countries/<国>/indicators/<指標名>.json（世界の指標は data/world/indicators/、
  地域・市町村の指標は data/regions/<地域>/indicators/）。
  形は packages/schema の IndicatorSeriesSchema。
"""

from __future__ import annotations

import datetime as dt
import json
import math
import pathlib
import urllib.request
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any

ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW_DIR = ROOT / "data" / "raw"
SOURCES_JSON = ROOT / "data" / "sources.json"

# P1 の対象期間（CLAUDE.md 8章）。暦年・年度の値をこの範囲だけ出力する。
YEAR_FROM = 1960
YEAR_TO = 2025

# 連絡先などの個人情報は入れない（汎用のクライアント名だけ）。
USER_AGENT = "toki-no-machi-data-scripts/0.1"

_refresh = False


def set_refresh(value: bool) -> None:
    global _refresh
    _refresh = value


@dataclass(frozen=True)
class Downloaded:
    body: bytes
    url: str
    retrieved_on: str  # YYYY-MM-DD


def download(
    url: str,
    source_id: str,
    filename: str,
    *,
    data: bytes | None = None,
    headers: dict[str, str] | None = None,
    timeout: int = 300,
    validate: Callable[[bytes], None] | None = None,
) -> Downloaded:
    """URL を取得して data/raw/<source_id>/<filename> に保存する。保存済みならそれを返す。

    validate を渡すと、保存する前に中身を確かめる（エラーの応答を保存して使い回さないため）。
    """
    path = RAW_DIR / source_id / filename
    meta_path = path.with_name(path.name + ".meta.json")
    if path.exists() and meta_path.exists() and not _refresh:
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        return Downloaded(path.read_bytes(), meta["url"], meta["retrievedOn"])

    request = urllib.request.Request(
        url, data=data, headers={"User-Agent": USER_AGENT, **(headers or {})}
    )
    with urllib.request.urlopen(request, timeout=timeout) as response:
        body = response.read()
    if validate is not None:
        validate(body)
    retrieved_on = dt.datetime.now(dt.timezone.utc).date().isoformat()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(body)
    meta_path.write_text(
        json.dumps({"url": url, "retrievedOn": retrieved_on}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    return Downloaded(body, url, retrieved_on)


def in_range(year: int) -> bool:
    return YEAR_FROM <= year <= YEAR_TO


def round_value(value: float, digits: int) -> float:
    """平均などで作った値を、元の資料の桁数にそろえる（Python の round。-0.0 は 0.0 にする）。"""
    rounded = round(value, digits)
    return 0.0 if rounded == 0 else rounded


@dataclass
class Series:
    """IndicatorSeriesSchema（packages/schema/src/indicator-series.ts）と同じ形。"""

    id: str
    place: str
    title: str
    unit: str
    period: str
    aggregation: str
    price_basis: dict[str, Any]
    points: list[tuple[int, float]]
    sources: list[dict[str, str]]
    reference_date: str | None = None
    index_base: dict[str, Any] | None = None
    note: str | None = None
    # 出力しない補助情報：期間内で値がなかった年（TODO.md の材料）
    missing_years: list[int] = field(default_factory=list)

    def to_json(self) -> dict[str, Any]:
        out: dict[str, Any] = {
            "id": self.id,
            "place": self.place,
            "title": self.title,
            "unit": self.unit,
            "period": self.period,
            "aggregation": self.aggregation,
        }
        if self.reference_date is not None:
            out["referenceDate"] = self.reference_date
        out["priceBasis"] = self.price_basis
        if self.index_base is not None:
            out["indexBase"] = self.index_base
        out["points"] = [
            {"year": year, "value": value, "kind": "fact"} for year, value in self.points
        ]
        out["sources"] = self.sources
        if self.note is not None:
            out["note"] = self.note
        return out


def source_ref(source_id: str, downloaded: Downloaded, locator: str) -> dict[str, str]:
    return {"sourceId": source_id, "accessedOn": downloaded.retrieved_on, "locator": locator}


def make_points(
    values: dict[int, float], year_from: int = YEAR_FROM, year_to: int = YEAR_TO
) -> tuple[list[tuple[int, float]], list[int]]:
    """期間内の点を年順に並べ、期間内で値のない年も返す。

    期間はふつう YEAR_FROM〜YEAR_TO。1960年より前の前史データ（P11、D4）は、系列ごとに期間を指定する。
    """
    points: list[tuple[int, float]] = []
    for year in sorted(values):
        value = values[year]
        if not year_from <= year <= year_to:
            continue
        if not math.isfinite(value):
            raise ValueError(f"{year} 年の値が数値ではありません: {value}")
        points.append((year, value))
    present = {year for year, _ in points}
    missing = [year for year in range(year_from, year_to + 1) if year not in present]
    return points, missing


# 舞台に選べる市町（場所コード → 名前）。宝塚市と、P12 で足した隣の5つの市、P13 で足した三田市・猪名川町、
# 大阪府の北摂の7市3町と大阪市、P15 で足した神戸市と京都市、P16 で足した関西の11市・
# 熊本県の4市町・関東の11市区・福岡県と北海道と沖縄県の8市・ほかの大都市圏の7市。都道府県は場所コードの上2桁で分かる（prefecture_code）
HOME_PLACES = {
    "JP-28214": "宝塚市",
    "JP-28202": "尼崎市",
    "JP-28204": "西宮市",
    "JP-28206": "芦屋市",
    "JP-28207": "伊丹市",
    "JP-28217": "川西市",
    "JP-28219": "三田市",
    "JP-28301": "猪名川町",
    "JP-28100": "神戸市",
    "JP-27100": "大阪市",
    "JP-27203": "豊中市",
    "JP-27204": "池田市",
    "JP-27205": "吹田市",
    "JP-27207": "高槻市",
    "JP-27211": "茨木市",
    "JP-27220": "箕面市",
    "JP-27224": "摂津市",
    "JP-27301": "島本町",
    "JP-27321": "豊能町",
    "JP-27322": "能勢町",
    "JP-26100": "京都市",
    "JP-26204": "宇治市",
    "JP-26206": "亀岡市",
    "JP-26207": "城陽市",
    "JP-26208": "向日市",
    "JP-26209": "長岡京市",
    "JP-26210": "八幡市",
    "JP-26211": "京田辺市",
    "JP-25201": "大津市",
    "JP-27140": "堺市",
    "JP-29201": "奈良市",
    "JP-30201": "和歌山市",
    "JP-43100": "熊本市",
    "JP-43216": "合志市",
    "JP-43403": "大津町",
    "JP-43404": "菊陽町",
    "JP-08201": "水戸市",
    "JP-09201": "宇都宮市",
    "JP-10201": "前橋市",
    "JP-11100": "さいたま市",
    "JP-12100": "千葉市",
    "JP-13104": "新宿区",
    "JP-13108": "江東区",
    "JP-13112": "世田谷区",
    "JP-14100": "横浜市",
    "JP-14130": "川崎市",
    "JP-14150": "相模原市",
    "JP-40130": "福岡市",
    "JP-40100": "北九州市",
    "JP-40203": "久留米市",
    "JP-01100": "札幌市",
    "JP-01202": "函館市",
    "JP-01204": "旭川市",
    "JP-47201": "那覇市",
    "JP-47211": "沖縄市",
    "JP-04100": "仙台市",
    "JP-23100": "名古屋市",
    "JP-34100": "広島市",
    "JP-15100": "新潟市",
    "JP-22100": "静岡市",
    "JP-22130": "浜松市",
    "JP-33100": "岡山市",
}
PREFECTURES = {
    "01": "北海道",
    "04": "宮城県",
    "08": "茨城県",
    "09": "栃木県",
    "10": "群馬県",
    "11": "埼玉県",
    "12": "千葉県",
    "13": "東京都",
    "14": "神奈川県",
    "15": "新潟県",
    "22": "静岡県",
    "23": "愛知県",
    "25": "滋賀県",
    "26": "京都府",
    "27": "大阪府",
    "28": "兵庫県",
    "29": "奈良県",
    "30": "和歌山県",
    "33": "岡山県",
    "34": "広島県",
    "40": "福岡県",
    "43": "熊本県",
    "47": "沖縄県",
}

# 舞台に選べる政令指定都市 → 区のコードの範囲（最初, 最後）。区ごとの値しかない資料を、市のものとして扱うために使う。
# packages/engine/src/region/place.ts の WARDS_OF_CITY と同じにする
CITY_WARDS = {
    "JP-26100": ("26101", "26199"),
    "JP-27100": ("27101", "27139"),
    "JP-28100": ("28101", "28199"),
    "JP-01100": ("01101", "01110"),
    "JP-04100": ("04101", "04105"),
    "JP-11100": ("11101", "11110"),
    "JP-12100": ("12101", "12106"),
    "JP-14100": ("14101", "14118"),
    "JP-14130": ("14131", "14137"),
    "JP-14150": ("14151", "14153"),
    "JP-15100": ("15101", "15108"),
    "JP-22100": ("22101", "22103"),
    "JP-22130": ("22131", "22140"),
    "JP-23100": ("23101", "23116"),
    "JP-27140": ("27141", "27147"),
    "JP-33100": ("33101", "33104"),
    "JP-34100": ("34101", "34108"),
    "JP-40100": ("40101", "40109"),
    "JP-40130": ("40131", "40137"),
    "JP-43100": ("43101", "43105"),
}

# いまの市になる前のコード。政令指定都市になってコードが変わった市は前のコード1つ、合併で新しくできた市は前の市や町のすべて
# （前の市や町の値を足すと、できたときの市と同じ区域になる）。あとから編入した市や町は入れない（区域が広がった年に値が増える）
FORMER_CODES = {
    "JP-04100": ("04201",),  # 仙台市（1989年に政令指定都市）
    "JP-11100": ("11204", "11205", "11220"),  # さいたま市（2001年に浦和市・大宮市・与野市が合併）
    "JP-12100": ("12201",),  # 千葉市（1992年に政令指定都市）
    "JP-14150": ("14209",),  # 相模原市（2010年に政令指定都市）
    "JP-15100": ("15201",),  # 新潟市（2007年に政令指定都市）
    "JP-22100": ("22201",),  # 静岡市（2005年に政令指定都市）
    "JP-22130": ("22202",),  # 浜松市（2007年に政令指定都市）
    "JP-26211": ("26342",),  # 京田辺市（1997年に市になる前の田辺町）
    "JP-27140": ("27201",),  # 堺市（2006年に政令指定都市）
    "JP-33100": ("33201",),  # 岡山市（2009年に政令指定都市）
    "JP-43100": ("43201",),  # 熊本市（2012年に政令指定都市）
    "JP-43216": ("43405", "43407"),  # 合志市（2006年に合志町・西合志町が合併）
}

# 地域・市町村の指標の置き場所（場所コードの小文字 → data/regions/ の下のフォルダ）。
# 地域を足すときはここに足す（CLAUDE.md 4章：data/regions/jp-hanshin/ は阪神間）。
# 指標のファイル名には市の名前が入らないので、宝塚市のほかの市町は市町ごとのフォルダに分ける（P12）。
# tests/support/load-data.ts の REGION_DIRS と同じにする。
REGION_DIRS = {
    "jp-28": "jp-hanshin",  # 兵庫県（阪神間の舞台の上の地域。県の出来事カードなど）
    "jp-28214": "jp-hanshin",  # 兵庫県宝塚市
    "jp-28202": "jp-hanshin-amagasaki",  # 兵庫県尼崎市
    "jp-28204": "jp-hanshin-nishinomiya",  # 兵庫県西宮市
    "jp-28206": "jp-hanshin-ashiya",  # 兵庫県芦屋市
    "jp-28207": "jp-hanshin-itami",  # 兵庫県伊丹市
    "jp-28217": "jp-hanshin-kawanishi",  # 兵庫県川西市
    "jp-28219": "jp-hanshin-sanda",  # 兵庫県三田市
    "jp-28301": "jp-hanshin-inagawa",  # 兵庫県川辺郡猪名川町
    "jp-28100": "jp-hyogo-kobe",  # 兵庫県神戸市
    "jp-26": "jp-kyoto",  # 京都府
    "jp-26100": "jp-kyoto-kyoto",  # 京都府京都市
    "jp-27": "jp-osaka",  # 大阪府
    "jp-27100": "jp-osaka-osaka",  # 大阪府大阪市
    "jp-27203": "jp-hokusetsu-toyonaka",  # 大阪府豊中市
    "jp-27204": "jp-hokusetsu-ikeda",  # 大阪府池田市
    "jp-27205": "jp-hokusetsu-suita",  # 大阪府吹田市
    "jp-27207": "jp-hokusetsu-takatsuki",  # 大阪府高槻市
    "jp-27211": "jp-hokusetsu-ibaraki",  # 大阪府茨木市
    "jp-27220": "jp-hokusetsu-minoh",  # 大阪府箕面市
    "jp-27224": "jp-hokusetsu-settsu",  # 大阪府摂津市
    "jp-27301": "jp-hokusetsu-shimamoto",  # 大阪府三島郡島本町
    "jp-27321": "jp-hokusetsu-toyono",  # 大阪府豊能郡豊能町
    "jp-27322": "jp-hokusetsu-nose",  # 大阪府豊能郡能勢町
    "jp-26204": "jp-kyoto-uji",  # 京都府宇治市
    "jp-26206": "jp-kyoto-kameoka",  # 京都府亀岡市
    "jp-26207": "jp-kyoto-joyo",  # 京都府城陽市
    "jp-26208": "jp-kyoto-muko",  # 京都府向日市
    "jp-26209": "jp-kyoto-nagaokakyo",  # 京都府長岡京市
    "jp-26210": "jp-kyoto-yawata",  # 京都府八幡市
    "jp-26211": "jp-kyoto-kyotanabe",  # 京都府京田辺市
    "jp-25201": "jp-shiga-otsu",  # 滋賀県大津市
    "jp-27140": "jp-osaka-sakai",  # 大阪府堺市
    "jp-29201": "jp-nara-nara",  # 奈良県奈良市
    "jp-30201": "jp-wakayama-wakayama",  # 和歌山県和歌山市
    "jp-43100": "jp-kumamoto-kumamoto",  # 熊本県熊本市
    "jp-43216": "jp-kumamoto-koshi",  # 熊本県合志市
    "jp-43403": "jp-kumamoto-ozu",  # 熊本県菊池郡大津町
    "jp-43404": "jp-kumamoto-kikuyo",  # 熊本県菊池郡菊陽町
    "jp-08201": "jp-ibaraki-mito",  # 茨城県水戸市
    "jp-09201": "jp-tochigi-utsunomiya",  # 栃木県宇都宮市
    "jp-10201": "jp-gunma-maebashi",  # 群馬県前橋市
    "jp-11100": "jp-saitama-saitama",  # 埼玉県さいたま市
    "jp-12100": "jp-chiba-chiba",  # 千葉県千葉市
    "jp-13104": "jp-tokyo-shinjuku",  # 東京都新宿区
    "jp-13108": "jp-tokyo-koto",  # 東京都江東区
    "jp-13112": "jp-tokyo-setagaya",  # 東京都世田谷区
    "jp-14100": "jp-kanagawa-yokohama",  # 神奈川県横浜市
    "jp-14130": "jp-kanagawa-kawasaki",  # 神奈川県川崎市
    "jp-14150": "jp-kanagawa-sagamihara",  # 神奈川県相模原市
    "jp-40130": "jp-fukuoka-fukuoka",  # 福岡県福岡市
    "jp-40100": "jp-fukuoka-kitakyushu",  # 福岡県北九州市
    "jp-40203": "jp-fukuoka-kurume",  # 福岡県久留米市
    "jp-01100": "jp-hokkaido-sapporo",  # 北海道札幌市
    "jp-01202": "jp-hokkaido-hakodate",  # 北海道函館市
    "jp-01204": "jp-hokkaido-asahikawa",  # 北海道旭川市
    "jp-47201": "jp-okinawa-naha",  # 沖縄県那覇市
    "jp-47211": "jp-okinawa-okinawa",  # 沖縄県沖縄市
    "jp-04100": "jp-miyagi-sendai",  # 宮城県仙台市
    "jp-23100": "jp-aichi-nagoya",  # 愛知県名古屋市
    "jp-34100": "jp-hiroshima-hiroshima",  # 広島県広島市
    "jp-15100": "jp-niigata-niigata",  # 新潟県新潟市
    "jp-22100": "jp-shizuoka-shizuoka",  # 静岡県静岡市
    "jp-22130": "jp-shizuoka-hamamatsu",  # 静岡県浜松市
    "jp-33100": "jp-okayama-okayama",  # 岡山県岡山市
    # 都道府県（県の制度と、県の出来事カード）
    "jp-01": "jp-hokkaido",  # 北海道
    "jp-04": "jp-miyagi",  # 宮城県
    "jp-08": "jp-ibaraki",  # 茨城県
    "jp-09": "jp-tochigi",  # 栃木県
    "jp-10": "jp-gunma",  # 群馬県
    "jp-11": "jp-saitama",  # 埼玉県
    "jp-12": "jp-chiba",  # 千葉県
    "jp-13": "jp-tokyo",  # 東京都
    "jp-14": "jp-kanagawa",  # 神奈川県
    "jp-15": "jp-niigata",  # 新潟県
    "jp-22": "jp-shizuoka",  # 静岡県
    "jp-23": "jp-aichi",  # 愛知県
    "jp-25": "jp-shiga",  # 滋賀県
    "jp-29": "jp-nara",  # 奈良県
    "jp-30": "jp-wakayama",  # 和歌山県
    "jp-33": "jp-okayama",  # 岡山県
    "jp-34": "jp-hiroshima",  # 広島県
    "jp-40": "jp-fukuoka",  # 福岡県
    "jp-43": "jp-kumamoto",  # 熊本県
    "jp-47": "jp-okinawa",  # 沖縄県
}


def prefecture_code(place: str) -> str:
    """場所コードの都道府県コード（"JP-28214" → "28"）。"""
    return place.removeprefix("JP-")[:2]


def places_in(pref: str) -> dict[str, str]:
    """その都道府県の、舞台に選べる市町。"""
    return {place: name for place, name in HOME_PLACES.items() if prefecture_code(place) == pref}


def series_dir(place_prefix: str) -> pathlib.Path:
    """指標IDの「場所」の部分から、書き出すフォルダを決める。"""
    if place_prefix == "world":
        return ROOT / "data" / "world"
    if "-" in place_prefix:
        if place_prefix not in REGION_DIRS:
            raise ValueError(f"地域 {place_prefix} の置き場所が REGION_DIRS にありません")
        return ROOT / "data" / "regions" / REGION_DIRS[place_prefix]
    return ROOT / "data" / "countries" / place_prefix


def write_series(series: Series) -> pathlib.Path:
    place_prefix, name = series.id.split(".", 1)
    # 世界の指標は data/world/、国の指標は data/countries/<国>/、地域の指標は data/regions/<地域>/ に置く
    base = series_dir(place_prefix)
    path = base / "indicators" / f"{name}.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(series.to_json(), ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    return path


# ---------------------------------------------------------------------------
# 和暦
# ---------------------------------------------------------------------------

ERA_OFFSETS = {"明治": 1867, "大正": 1911, "昭和": 1925, "平成": 1988, "令和": 2018}
ERA_LETTERS = {"M": "明治", "T": "大正", "S": "昭和", "H": "平成", "R": "令和"}


def era_to_year(era: str, year_in_era: int) -> int:
    if era not in ERA_OFFSETS:
        raise ValueError(f"知らない元号です: {era}")
    if year_in_era < 1:
        raise ValueError(f"元号の年が不正です: {era}{year_in_era}")
    return ERA_OFFSETS[era] + year_in_era


def to_halfwidth_digits(text: str) -> str:
    return text.translate(str.maketrans("０１２３４５６７８９", "0123456789"))

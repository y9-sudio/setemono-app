"""1950〜1975年の国勢調査の、市ごとの年齢別の人数と世帯数（P18）。

e-Stat の時系列データ（第6表）と統計ダッシュボードには1980年より前の市区町村の値がない。ここでは次の2つから取る。

1. 国勢調査の報告書（e-Stat の PDF）。スキャンした画像で文字を取り出せないので、表を目で読んだ値をこのファイルに書く。
   年齢は5歳ごとの人数の合計が総数と合うこと、世帯は普通世帯と準世帯の合計が総数と合うことを、作るたびに確かめる。
   年齢が市ごとに載っているのは大きな市だけ（1960年は6大都市、1965年は7大都市、1970・1975年は人口50万以上の市）。
2. 市や区が、自由に使える条件で公開している国勢調査の集計表（横浜市・名古屋市・和歌山市・新宿区）。

年齢は、その表の総数が、このゲームの人口の指標（組み替えた値を含む）と1%以内で同じ年だけを使う。
区域が違う年（たとえば1970年の広島市・1960年の名古屋市）の割合は使わない。
"""

from __future__ import annotations

import csv
import io
import json

from .common import Downloaded, download, series_dir, source_ref
from .tables import ESTAT, _sheet_rows, _text

CENSUS = "jp-stat-census"
YOKOHAMA = "jp-yokohama-statistics-portal"
NAGOYA = "jp-nagoya-statistics"
WAKAYAMA = "jp-wakayama-city-census"
SHINJUKU = "jp-shinjuku-census-ages"

Values = dict[int, float]
Refs = list[dict[str, str]]
Counts = tuple[int, int, int]  # 15歳未満・15〜64歳・65歳以上の人数

AREA_TOLERANCE = 0.01  # 総数がこれより大きく違う年は、区域が違うとみなす

# 年 → (statInfId, 表の名前)
AGE_BOOKS = {
    1960: ("000008196549", "昭和35年国勢調査 第1表「年齢（5歳階級），男女別人口」（6大都市）"),
    1965: ("000008196700", "昭和40年国勢調査 第1表「年齢（5歳階級），男女別人口」（7大都市）"),
    1970: ("000007914968", "昭和45年国勢調査 第2表「年齢（5歳階級），男女別人口」（人口50万以上の市）"),
    1975: ("000007916807", "昭和50年国勢調査 第2表「年齢（5歳階級），男女別人口」（人口50万以上の市）"),
}
OKINAWA_AGES = ("000007915341", "昭和45年国勢調査 沖縄県 第2表「年齢（5歳階級），男女別人口」")

# 年 → 市 → (総数, 0〜4歳・5〜9歳 … 95〜99歳・100歳以上 の人数。1975年は最後に年齢「不詳」)
AGES: dict[int, dict[str, tuple[int, str]]] = {
    1960: {
        "JP-26100": (1284818, "83295 89531 134253 152471 142956 119302 100459 79787 68995 73775 67585 56600 43754 30842 21008 12354 5930 1611 287 23 0"),  # 京都市
        "JP-27100": (3011563, "228536 231613 289607 377541 367082 320849 253349 193003 157498 152988 131211 110440 83090 53218 33357 18007 7536 2224 389 25 0"),  # 大阪市
        "JP-28100": (1113977, "84931 87596 111271 119670 113900 114468 99937 76653 61633 60810 51894 44818 34860 22789 15113 8234 3970 1188 227 14 1"),  # 神戸市
    },
    1965: {
        "JP-23100": (1935430, "170806 133551 133042 238411 241377 204913 178953 146353 110581 88989 82716 66470 53322 38070 24396 14133 6771 2096 450 27 3"),  # 名古屋市
        "JP-26100": (1365007, "101321 81105 88885 170963 171096 124363 112917 96640 77451 67190 70844 63829 51723 37923 24497 14583 6685 2439 518 35 0"),  # 京都市
        "JP-27100": (3156222, "258182 209766 223277 384078 407999 326039 280400 233396 180985 148677 142038 120059 96763 68507 40765 22039 9397 3029 773 48 5"),  # 大阪市
        "JP-28100": (1216666, "99244 83841 88436 132538 133286 117410 112316 98478 75577 60580 58806 49256 40846 30084 18417 10665 4575 1851 430 26 4"),  # 神戸市
        "JP-40100": (1042388, "88445 83325 96882 115558 98682 94323 95669 85939 66715 51907 47189 37753 30017 22683 14152 7960 3599 1281 280 29 0"),  # 北九州市
    },
    1970: {
        "JP-01100": (1010123, "90358 75599 63939 97169 134917 107559 91868 82725 67463 50497 39242 34573 27959 20592 13207 7261 3519 1271 371 31 3"),  # 札幌市
        "JP-04100": (545065, "46875 40350 37743 54095 69042 51867 46343 44172 38255 30248 22551 19276 16144 12039 7965 4762 2356 778 191 13 0"),  # 仙台市
        "JP-14130": (973486, "96989 72731 55314 88495 138775 119921 96815 78966 61794 45072 35562 29353 20973 14979 9338 5023 2373 815 186 11 1"),  # 川崎市
        "JP-26100": (1419165, "113030 95654 78889 120062 202009 135224 110789 104711 90968 73778 64115 65747 58179 45344 30932 17514 8504 2904 749 60 3"),  # 京都市
        "JP-27100": (2980487, "239225 218720 188076 261120 389870 297868 249384 237690 203442 161644 132357 123388 102353 79229 52066 27092 12132 3817 934 75 5"),  # 大阪市
        "JP-27140": (594367, "63901 49356 36436 46108 66022 68018 59355 50018 38878 27783 21646 20658 17227 13035 8504 4550 2008 687 171 6 0"),  # 堺市
        "JP-28100": (1288937, "108815 95325 82148 103215 146426 125536 109015 108253 94830 73399 58383 55021 45239 35944 24802 13362 6450 2094 620 55 5"),  # 神戸市
        "JP-28202": (553696, "55644 42952 33820 44853 68793 63260 53197 45314 36305 27445 22185 20176 15577 11190 6985 3587 1706 556 143 7 1"),  # 尼崎市
        "JP-40100": (1042321, "90084 81298 77467 92826 105419 93430 86809 87472 78645 62383 47960 42666 34159 26107 18588 10248 4687 1580 448 43 2"),  # 北九州市
        "JP-40130": (853270, "75591 63485 55766 78890 108135 82876 74499 70594 59259 46445 35307 31354 25351 19094 13370 7926 3615 1302 376 34 1"),  # 福岡市
    },
    1975: {
        "JP-01100": (1240613, "115000 94985 81196 91685 136133 151267 114883 96285 87274 72035 54443 43130 36294 27730 19075 11057 5077 1847 429 59 0 729"),  # 札幌市
        "JP-04100": (615473, "54880 46814 41288 51881 68596 65590 52672 46101 44061 38289 29049 21739 18607 14722 10232 6002 3009 1078 233 21 1 608"),  # 仙台市
        "JP-12100": (659356, "77616 65316 46441 37633 51525 74954 75429 62853 48555 33621 23017 17939 15436 11560 8115 4843 2158 879 203 22 2 1239"),  # 千葉市
        "JP-14130": (1014951, "98203 81021 65480 70971 113796 124577 100811 82758 71385 58173 42631 33299 27655 18813 12683 7201 3222 1200 281 31 1 759"),  # 川崎市
        "JP-26100": (1461059, "119872 104930 91492 105023 158101 152260 118965 102293 98915 86763 69983 59996 61653 52557 38240 23315 10873 3944 871 111 8 894"),  # 京都市
        "JP-27100": (2778987, "214515 204761 196148 196347 255947 284756 233556 214565 212137 183798 144767 117250 109488 87513 62843 36900 15819 5259 1114 127 8 1369"),  # 大阪市
        "JP-27140": (750688, "84800 68429 52584 44449 61180 89368 79922 63950 53257 41461 28863 22186 20925 16354 11593 6703 2929 986 217 27 2 503"),  # 堺市
        "JP-28100": (1360605, "119997 104650 93863 90691 112616 136968 118101 104338 105267 92538 70404 55185 51413 41072 30621 19207 8398 3099 702 83 9 1383"),  # 神戸市
        "JP-28202": (545783, "52846 45215 37633 35709 48899 61607 52172 44352 39491 33094 25044 19980 18259 13657 9107 5172 2217 779 165 18 0 367"),  # 尼崎市
        "JP-33100": (513471, "47037 38609 34815 36451 41370 51547 44007 36636 38314 33621 25699 20295 20054 16756 13274 8729 4076 1599 389 43 3 147"),  # 岡山市
        "JP-34100": (852611, "85063 67947 54193 58081 77118 97956 80317 65263 59483 52735 40684 31750 27914 21106 14876 10077 5029 2008 508 75 6 422"),  # 広島市
        "JP-40100": (1058058, "93385 83851 76494 75343 84278 102513 88691 80867 81847 73154 57148 43860 39838 30664 22021 14013 6360 2261 539 74 3 854"),  # 北九州市
        "JP-40130": (1002201, "93251 77886 65058 76653 108227 111222 87432 76304 71797 60240 46303 35098 31080 24243 17335 10923 5561 1890 456 61 3 1178"),  # 福岡市
    },
}
# 沖縄市は1974年に合併したので、その前のコザ市と美里村の合計（人口の指標の1970年と同じ）
AGES_OKINAWA_1970: dict[str, tuple[tuple[int, str], ...]] = {
    "JP-47201": ((276380, "31494 28657 27738 30894 24768 21523 23732 20917 16181 12033 9645 7918 6633 5346 3819 2551 1510 715 238 66 2"),),
    "JP-47211": (
        (58658, "7195 6723 6443 6384 4995 4263 5180 4903 3321 2217 1788 1464 1131 962 687 479 299 132 76 16 0"),
        (24123, "2749 2716 2970 2697 1880 1604 1911 1651 1326 999 866 693 616 468 402 292 166 81 30 6 0"),
    ),
}

HOUSEHOLD_BOOKS = {
    1965: ("000008196709", "昭和40年国勢調査 第9表（世帯の種類別の世帯数、7大都市）"),
    1970: ("000007914987", "昭和45年国勢調査 第21表（世帯の種類別の世帯数、人口50万以上の市）"),
    1975: ("000007916821", "昭和50年国勢調査 第9表（世帯の種類別の世帯数、人口50万以上の市）"),
}
OKINAWA_HOUSEHOLDS = ("000007915362", "昭和45年国勢調査 沖縄県 第23表（世帯の種類別の世帯数）")
# 年 → 市 → (総数, 普通世帯, 準世帯)。1975年の総数には、種類の分からない世帯も入る
HOUSEHOLDS: dict[int, dict[str, tuple[int, int, int]]] = {
    1965: {"JP-40100": (271365, 259302, 12063)},
    1970: {
        "JP-01100": (312234, 286547, 25687),
        "JP-04100": (163301, 146621, 16680),
        "JP-14130": (289959, 275081, 14878),
        "JP-27140": (163468, 159456, 4012),
        "JP-40100": (297233, 286678, 10555),
        "JP-40130": (260376, 235923, 24453),
        "JP-14100": (643262, 616600, 26662),
        "JP-23100": (575987, 548448, 27539),
    },
    1975: {
        "JP-01100": (419475, 395518, 23476),
        "JP-04100": (200455, 184957, 15043),
        "JP-12100": (196206, 191682, 3753),
        "JP-14130": (326203, 315327, 10279),
        "JP-27140": (221454, 218068, 3047),
        "JP-33100": (156933, 151056, 5767),
        "JP-34100": (274779, 262727, 11761),
        "JP-40100": (323856, 314595, 8631),
        "JP-40130": (333928, 307046, 26012),
    },
}
HOUSEHOLDS_NAHA_1970 = (70213, 66495, 3718)

DORMITORY_NOTE = (
    "1975年までの国勢調査は会社の独身寮などを1棟で1世帯と数え、1980年からは1人を1世帯と数えるので、"
    "1975年と1980年は同じ数え方ではない。"
)

YOKOHAMA_AGES = "https://www.city.yokohama.lg.jp/city-info/yokohamashi/tokei-chosa/portal/jinko/choki.files/4.xlsx"
NAGOYA_AGES = (
    "https://www.city.nagoya.jp/_res/projects/default_project/_page_/001/003/899/1_nenrei5saikaikyubetsu_jikou.xls"
)
WAKAYAMA_CENSUS = (
    "https://data.bodik.jp/ja/dataset/983772f9-9842-41e2-8a76-9186543df0e5/resource/"
    "7d514ca8-0e75-45f4-8b81-b7165cd3bc18/download/302015_population_npc_02_trends.csv"
)
SHINJUKU_AGES = "http://linkdata.org/download/rdf1s7891i/link/nenrei3kubunbetsu_jinko_suii2015.txt"


def _pdf(stat_id: str, year: int, kind: str) -> Downloaded:
    got = download(ESTAT.format(stat_id, 2), CENSUS, f"{year}_{kind}_{stat_id}.pdf")
    if not got.body.startswith(b"%PDF"):
        raise ValueError(f"{stat_id} が PDF ではありません")
    return got


def three_groups(total: int, text: str) -> Counts:
    """5歳ごとの人数を3区分にまとめる。合計（年齢「不詳」を含む）が総数と合わなければ止まる（読み間違い）。"""
    groups = [int(value) for value in text.split()]
    if len(groups) not in (21, 22) or sum(groups) != total:
        raise ValueError(f"年齢別の人数の合計が総数 {total} と合いません（読み間違い）: {sum(groups)}")
    return sum(groups[:3]), sum(groups[3:13]), sum(groups[13:21])


def _from_books(place: str) -> list[tuple[int, int, Counts, dict[str, str]]]:
    out = []
    for year, by_place in AGES.items():
        if place in by_place:
            stat_id, title = AGE_BOOKS[year]
            total, text = by_place[place]
            ref = source_ref(CENSUS, _pdf(stat_id, year, "ages"), f"{title}、{stat_id}")
            out.append((year, total, three_groups(total, text), ref))
    if place in AGES_OKINAWA_1970:
        stat_id, title = OKINAWA_AGES
        parts = AGES_OKINAWA_1970[place]
        groups = [three_groups(total, text) for total, text in parts]
        counts = (sum(g[0] for g in groups), sum(g[1] for g in groups), sum(g[2] for g in groups))
        ref = source_ref(CENSUS, _pdf(stat_id, 1970, "ages_okinawa"), f"{title}、{stat_id}")
        out.append((1970, sum(total for total, _ in parts), counts, ref))
    return out


def _yokohama() -> list[tuple[int, int, Counts, dict[str, str]]]:
    got = download(YOKOHAMA_AGES, YOKOHAMA, "4_ages.xlsx")
    rows = _sheet_rows(got.body)
    if _text("年齢（各歳）、男女別人口") not in _text(rows[0][0]):
        raise ValueError("横浜市の年齢別人口の表が想定と違います")
    by_label = {_text(row[0]): row for row in rows if row[0] is not None}
    ref = source_ref(YOKOHAMA, got, "長期時系列データ 第4表「年齢（各歳）、男女別人口－横浜市」")
    out = []
    for year in range(1950, 1976, 5):
        column = [_text(cell) for cell in rows[3]].index(f"{year}年") - 2
        if _text(rows[4][column]) != "総数":
            raise ValueError(f"横浜市の年齢別人口の表の{year}年の列が想定と違います")
        total, young, working, old = (int(by_label[_text(label)][column]) for label in ("総数", "15歳未満", "15～64歳", "65歳以上"))
        out.append((year, total, (young, working, old), ref))
    return out


def _nagoya() -> list[tuple[int, int, Counts, dict[str, str]]]:
    got = download(NAGOYA_AGES, NAGOYA, "census_ages.xls")
    rows = _sheet_rows(got.body)
    header = next(row for row in rows if _text(row[0]) == "市区")
    by_label = {_text(row[1]): row for row in rows if _text(row[0]) == "名古屋市"}
    ref = source_ref(NAGOYA, got, "国勢調査 時系列 第1表「区、年齢（5歳階級）別人口」の名古屋市")
    labels = [_text(label) for label in ("総数", "（再掲）15歳未満", "（再掲）15～64歳", "（再掲）65歳以上")]
    out = []
    for year in range(1950, 1976, 5):
        column = [_text(cell) for cell in header].index(f"昭和{year - 1925}年")
        total, young, working, old = (int(by_label[label][column]) for label in labels)
        out.append((year, total, (young, working, old), ref))
    return out


def wakayama_rows() -> tuple[dict[int, dict[str, int]], Downloaded]:
    """和歌山市の国勢調査の表（1960年〜）。年 → 列の名前 → 値。"""
    got = download(WAKAYAMA_CENSUS, WAKAYAMA, "census_trends.csv")
    out = {}
    for row in csv.DictReader(io.StringIO(got.body.decode("utf-8-sig"))):
        year = int(row["年次(西暦)(年)"])
        if row["時点(日)"] != "10月1日":
            raise ValueError(f"和歌山市の表の{year}年の時点が10月1日ではありません")
        out[year] = {key: int(row[key]) for key in row if key.startswith(("世帯数", "人口_"))}
    return out, got


def _wakayama() -> list[tuple[int, int, Counts, dict[str, str]]]:
    rows, got = wakayama_rows()
    ref = source_ref(WAKAYAMA, got, "国勢調査-男女別、人口・世帯数の推移（年齢3区分）")
    keys = ("人口_15歳未満(人)", "人口_15歳以上65歳未満(人)", "人口_65歳以上(人)")
    return [
        (year, row["人口_総数(人)"], (row[keys[0]], row[keys[1]], row[keys[2]]), ref)
        for year, row in rows.items()
        if year <= 1975
    ]


def _shinjuku() -> list[tuple[int, int, Counts, dict[str, str]]]:
    got = download(SHINJUKU_AGES, SHINJUKU, "ages.txt")
    lines = got.body.decode("utf-8-sig").splitlines()
    if not any(line.startswith("#property\t総数") and "65歳以上" in line for line in lines):
        raise ValueError("新宿区の年齢3区分の表の列が想定と違います")
    ref = source_ref(SHINJUKU, got, "新宿区の年齢3区分別人口の推移（2015年国勢調査）")
    out = []
    for line in lines:
        if line and not line.startswith("#"):
            year = int(line.split("\t")[0].removesuffix("年"))
            total, young, working, old, _unknown = (int(cell) for cell in line.split("\t")[1:6])
            if year <= 1975:
                out.append((year, total, (young, working, old), ref))
    return out


CITY_TABLES = {"JP-14100": _yokohama, "JP-23100": _nagoya, "JP-30201": _wakayama, "JP-13104": _shinjuku}


def _our_population(place: str) -> Values:
    path = series_dir(place.lower()) / "indicators" / "population.json"
    return {point["year"]: point["value"] for point in json.loads(path.read_text(encoding="utf-8"))["points"]}


def same_area(value: float, ours: float) -> bool:
    return abs(value / ours - 1) <= AREA_TOLERANCE


def early_ages(place: str) -> tuple[dict[int, Counts], Refs]:
    """1950〜1975年の年齢3区分の人数と出典。人口の指標と区域が違う年は入れない。"""
    found = [*_from_books(place), *(CITY_TABLES[place]() if place in CITY_TABLES else [])]
    ours = _our_population(place) if found else {}
    out: dict[int, Counts] = {}
    refs: Refs = []
    for year, total, counts, ref in found:
        unknown = total - sum(counts)
        if not 0 <= unknown <= total * AREA_TOLERANCE:
            raise ValueError(f"{place} の{year}年の年齢3区分の合計が総数と合いません")
        if year not in ours or not same_area(total, ours[year]):
            continue
        if out.setdefault(year, counts) != counts:
            raise ValueError(f"{place} の{year}年の年齢3区分が、2つの資料で違います")
        if ref not in refs:
            refs.append(ref)
    return dict(sorted(out.items())), refs


def early_households(place: str) -> tuple[Values, Refs]:
    """国勢調査の報告書の、1965〜1975年の世帯数と出典。"""
    rows = [(year, HOUSEHOLD_BOOKS[year], by_place[place]) for year, by_place in HOUSEHOLDS.items() if place in by_place]
    if place == "JP-47201":
        rows.append((1970, OKINAWA_HOUSEHOLDS, HOUSEHOLDS_NAHA_1970))
    out: Values = {}
    refs: Refs = []
    for year, (stat_id, title), (total, ordinary, quasi) in rows:
        rest = total - ordinary - quasi
        if rest != 0 and not (year == 1975 and 0 < rest <= total * AREA_TOLERANCE):
            raise ValueError(f"{place} の{year}年の普通世帯と準世帯の合計が総数と合いません（読み間違い）")
        out[year] = float(total)
        refs.append(source_ref(CENSUS, _pdf(stat_id, year, "households"), f"{title}、{stat_id}"))
    return out, refs

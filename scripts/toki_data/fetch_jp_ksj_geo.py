"""地図ビュー（P6）の形のデータ：市区町村の境界、人口集中地区（DID）、背景地図のタイル。

- 市区町村の境界：国土数値情報（行政区域データ）N03 2025年（令和7年1月1日時点）、関東・関西・九州の都府県と、
  舞台のあるほかの8道県（P16）。
  地価の表（jp.residential_land_price_by_municipality、2025年の地価公示の行政区域コード）とコードをそろえる。
  1つの市区町村（政令指定都市は区）の面をまとめて MultiPolygon にする。所属未定地（コードのない面）は除く。
- 人口集中地区：国土数値情報（人口集中地区データ）A16 の1995〜2020年（国勢調査の5年ごと）。
  1990年以前は利用条件が「非商用」で、写しを配れないので使わない（data/TODO.md）。
  年によってファイルの形（GeoJSON の有無）が違うので、どの年にもある Shapefile を読む。
  1995〜2005年のファイルは JGD2000、2010年以降は JGD2011（どちらも緯度経度。違いは数cm程度で、地図の表示では区別しない）。
- 背景地図：地理院タイル（淡色地図・標高タイル）。画面がその場で読み込む。タイルの URL と出典の文面をデータにし、
  スクリプトで見本のタイルが取れることを確かめる。

形はそのままでは大きいので、線を間引く（Douglas-Peucker 法、許容誤差は下の TOLERANCE）。間引くと隣り合う
市区町村の境目にわずかなすき間や重なりができる（地図の表示用。面積などの計算には使わない）。
"""

from __future__ import annotations

import io
import json
import struct
import zipfile
from typing import Any

from . import municipal_codes
from .common import Downloaded, download, source_ref
from .fetch_jp_ksj_land_price import REGIONS

BOUNDARY_SOURCE_ID = "jp-mlit-ksj-administrative-areas"
BOUNDARY_URL = "https://nlftp.mlit.go.jp/ksj/gml/data/N03/N03-2025/N03-20250101_{pref}_GML.zip"
BOUNDARY_GEOJSON = "N03-20250101_{pref}.geojson"
BOUNDARY_DATE = "2025-01-01"

DID_SOURCE_ID = "jp-mlit-ksj-did"
DID_URL = "https://nlftp.mlit.go.jp/ksj/gml/data/A16/A16-{yy}/A16-{yy}_{pref}_GML.zip"
DID_YEARS = [1995, 2000, 2005, 2010, 2015, 2020]

TILE_SOURCE_ID = "jp-gsi-tiles"
TILE_LIST_URL = "https://maps.gsi.go.jp/development/ichiran.html"
PALE_TILES = "https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png"
DEM_TILES = "https://cyberjapandata.gsi.go.jp/xyz/dem_png/{z}/{x}/{y}.png"
SMALL_SCALE_ATTRIBUTION = (
    "The bathymetric contours are derived from those contained within the GEBCO Digital Atlas, "
    "published by the BODC on behalf of IOC and IHO (2003) (https://www.gebco.net) "
    "海上保安庁許可第292502号（水路業務法第25条に基づく類似刊行物） "
    'Shoreline data is derived from: United States. National Imagery and Mapping Agency. '
    '"Vector Map Level 0 (VMAP0)." Bethesda, MD: Denver, CO: The Agency; USGS Information Services, 1997.'
)

# 線を間引く許容誤差（度）。0.0008度は緯度方向で約90m、DID は 0.0004度（約45m）
TOLERANCE = {"boundary": 0.0008, "did": 0.0004}
# 座標の小数の桁（5桁で約1m）
DIGITS = 5
# 間引いた後、これより小さい面（度²）は捨てる（小さな島や飛び地。ただし市区町村ごとに一番大きい面は残す）
MIN_AREA = {"boundary": 2e-7, "did": 1e-7}

PREFECTURES = [(region, pref) for _key, (region, prefs) in REGIONS.items() for pref in prefs]


# ---------------------------------------------------------------- 線を間引く


def _simplify(points: list[tuple[float, float]], tolerance: float) -> list[tuple[float, float]]:
    """Douglas-Peucker 法（閉じた輪。最初と最後の点は同じ）。"""
    if len(points) <= 4:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    # 閉じた輪は、最初の点から一番遠い点で2つに分けてから間引く
    x0, y0 = points[0]
    far = max(range(len(points)), key=lambda i: (points[i][0] - x0) ** 2 + (points[i][1] - y0) ** 2)
    keep[far] = True
    stack = [(0, far), (far, len(points) - 1)]
    tol2 = tolerance * tolerance
    while stack:
        start, end = stack.pop()
        if end <= start + 1:
            continue
        ax, ay = points[start]
        bx, by = points[end]
        dx, dy = bx - ax, by - ay
        length2 = dx * dx + dy * dy
        best, best_d = -1, -1.0
        for i in range(start + 1, end):
            px, py = points[i]
            if length2 == 0:
                d = (px - ax) ** 2 + (py - ay) ** 2
            else:
                t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / length2))
                d = (px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2
            if d > best_d:
                best, best_d = i, d
        if best_d > tol2:
            keep[best] = True
            stack.append((start, best))
            stack.append((best, end))
    return [p for p, k in zip(points, keep) if k]


def _signed_area(ring: list[list[float]]) -> float:
    return sum(
        ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1] for i in range(len(ring) - 1)
    ) / 2


def _clean_ring(ring: list[tuple[float, float]], tolerance: float, outer: bool) -> list[list[float]] | None:
    simplified = _simplify(ring, tolerance)
    out: list[list[float]] = []
    for x, y in simplified:
        point = [round(x, DIGITS), round(y, DIGITS)]
        if not out or out[-1] != point:
            out.append(point)
    if len(out) < 4 or out[0] != out[-1]:
        return None
    area = _signed_area(out)
    if area == 0:
        return None
    # GeoJSON（RFC 7946）の向き：外側は反時計回り、穴は時計回り
    if (area > 0) != outer:
        out.reverse()
    return out


def _clean_polygons(
    polygons: list[list[list[tuple[float, float]]]], kind: str
) -> list[list[list[list[float]]]]:
    """[外側, 穴...] の面の並びを間引く。小さな面は捨てる（一番大きい面は必ず残す）。"""
    cleaned: list[tuple[float, list[list[list[float]]]]] = []
    for rings in polygons:
        outer = _clean_ring(rings[0], TOLERANCE[kind], outer=True)
        if outer is None:
            continue
        holes = [h for h in (_clean_ring(r, TOLERANCE[kind], outer=False) for r in rings[1:]) if h]
        cleaned.append((abs(_signed_area(outer)), [outer, *holes]))
    if not cleaned:
        return []
    cleaned.sort(key=lambda item: -item[0])
    return [cleaned[0][1]] + [poly for area, poly in cleaned[1:] if area >= MIN_AREA[kind]]


def _bbox(polygons: list[list[list[list[float]]]]) -> list[float]:
    xs = [p[0] for poly in polygons for p in poly[0]]
    ys = [p[1] for poly in polygons for p in poly[0]]
    return [min(xs), min(ys), max(xs), max(ys)]


def _centroid(polygons: list[list[list[list[float]]]]) -> list[float]:
    """一番大きい面の外側の輪の重心（印を置く位置）。"""
    ring = polygons[0][0]
    a = cx = cy = 0.0
    for i in range(len(ring) - 1):
        cross = ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
        a += cross
        cx += (ring[i][0] + ring[i + 1][0]) * cross
        cy += (ring[i][1] + ring[i + 1][1]) * cross
    if a == 0:
        return ring[0]
    return [round(cx / (3 * a), DIGITS), round(cy / (3 * a), DIGITS)]


# ---------------------------------------------------------------- Shapefile と dBASE を読む


def _read_shp_polygons(body: bytes, shx: bytes) -> list[list[list[list[tuple[float, float]]]]]:
    """Shapefile（面、shape type 5）を読む。レコードごとに [外側, 穴...] の面の並びを返す。

    レコードの位置は索引（.shx）で読む（2010年の広島県のファイルは、レコードのあいだに使われていない部分がある）。
    Shapefile の輪は外側が時計回り、穴が反時計回り。穴は直前の外側の輪に属するとする。
    """
    file_code, = struct.unpack(">i", body[0:4])
    shape_type, = struct.unpack("<i", body[32:36])
    if file_code != 9994 or shape_type not in (5, 15, 25):
        raise ValueError(f"面の Shapefile ではありません（file code {file_code}, shape type {shape_type}）")
    records: list[list[list[list[tuple[float, float]]]]] = []
    for position in range(100, len(shx), 8):
        offset_words, length_words = struct.unpack(">ii", shx[position : position + 8])
        offset = offset_words * 2
        if struct.unpack(">i", body[offset + 4 : offset + 8]) != (length_words,):
            raise ValueError("Shapefile の索引と、レコードの長さが合いません")
        content = body[offset + 8 : offset + 8 + length_words * 2]
        record_type, = struct.unpack("<i", content[0:4])
        if record_type == 0:
            records.append([])
            continue
        num_parts, num_points = struct.unpack("<ii", content[36:44])
        parts = list(struct.unpack(f"<{num_parts}i", content[44 : 44 + 4 * num_parts]))
        start = 44 + 4 * num_parts
        coords = struct.unpack(f"<{2 * num_points}d", content[start : start + 16 * num_points])
        points = [(coords[2 * i], coords[2 * i + 1]) for i in range(num_points)]
        polygons: list[list[list[tuple[float, float]]]] = []
        for index, first in enumerate(parts):
            last = parts[index + 1] if index + 1 < num_parts else num_points
            ring = points[first:last]
            clockwise = _signed_area([list(p) for p in ring]) < 0
            if clockwise or not polygons:
                polygons.append([ring])
            else:
                polygons[-1].append(ring)
        records.append(polygons)
    return records


def _read_dbf(body: bytes, encoding: str) -> list[dict[str, str]]:
    count, = struct.unpack("<I", body[4:8])
    header_length, record_length = struct.unpack("<HH", body[8:12])
    fields: list[tuple[str, int]] = []
    offset = 32
    while body[offset] != 0x0D:
        name = body[offset : offset + 11].split(b"\0")[0].decode("ascii")
        fields.append((name, body[offset + 16]))
        offset += 32
    rows: list[dict[str, str]] = []
    for i in range(count):
        record = body[header_length + i * record_length : header_length + (i + 1) * record_length]
        position = 1  # 先頭の1バイトは削除の印
        row: dict[str, str] = {}
        for name, length in fields:
            row[name] = record[position : position + length].decode(encoding, errors="strict").strip()
            position += length
        rows.append(row)
    return rows


# ---------------------------------------------------------------- 市区町村の境界


def _ring_points(ring: list[list[float]]) -> list[tuple[float, float]]:
    return [(p[0], p[1]) for p in ring]


def build_boundaries() -> dict[str, Any]:
    names, names_got = municipal_codes.load()
    by_code: dict[str, dict[str, Any]] = {}
    refs: list[dict[str, str]] = []
    for region, pref in PREFECTURES:
        geojson = BOUNDARY_GEOJSON.format(pref=pref)

        def validate(body: bytes, geojson: str = geojson) -> None:
            with zipfile.ZipFile(io.BytesIO(body)) as archive:
                if geojson not in archive.namelist():
                    raise ValueError(f"{geojson} がありません")

        got = download(
            BOUNDARY_URL.format(pref=pref),
            BOUNDARY_SOURCE_ID,
            f"N03-20250101_{pref}_GML.zip",
            validate=validate,
        )
        with zipfile.ZipFile(io.BytesIO(got.body)) as archive:
            data = json.loads(archive.read(geojson).decode("utf-8"))
        prefecture_name = ""
        for feature in data["features"]:
            props = feature["properties"]
            code = props["N03_007"]
            if code is None or props["N03_004"] == "所属未定地":
                continue  # 所属未定地（コードがないか、都道府県コード＋000）
            if not code.startswith(pref):
                raise ValueError(f"{pref} のファイルに別の都道府県の面があります: {code}")
            municipality = names.get(code)
            if municipality is None:
                raise ValueError(f"行政区域コード {code} の名前が団体コードの一覧にありません")
            prefecture_name = municipality.prefecture
            geometry = feature["geometry"]
            if geometry["type"] == "Polygon":
                polygons = [geometry["coordinates"]]
            elif geometry["type"] == "MultiPolygon":
                polygons = geometry["coordinates"]
            else:
                raise ValueError(f"{code}：面ではない形です: {geometry['type']}")
            entry = by_code.setdefault(
                code,
                {"name": municipality.name, "parent": f"{municipality.prefecture}（{region}）", "polygons": []},
            )
            entry["polygons"].extend([[_ring_points(r) for r in poly] for poly in polygons])
        refs.append(source_ref(BOUNDARY_SOURCE_ID, got, f"N03-20250101_{pref}（{prefecture_name}）"))
    refs.append(source_ref(municipal_codes.SOURCE_ID, names_got, "R6.1.1現在の団体、R6.1.1政令指定都市（市区町村名）"))

    features = []
    for code in sorted(by_code):
        entry = by_code[code]
        polygons = _clean_polygons(entry["polygons"], "boundary")
        if not polygons:
            raise ValueError(f"{code}：間引いたら面がなくなりました")
        features.append(
            {
                "type": "Feature",
                "properties": {
                    "code": f"JP-{code}",
                    "name": entry["name"],
                    "parent": entry["parent"],
                    "center": _centroid(polygons),
                    "bbox": [round(v, DIGITS) for v in _bbox(polygons)],
                },
                "geometry": {"type": "MultiPolygon", "coordinates": polygons},
            }
        )
    return {
        "id": "jp.municipal_boundaries",
        "title": "市区町村の境界（関東・関西・九州とほかの8道県、2025年1月1日時点）",
        "kind": "fact",
        "referenceDate": BOUNDARY_DATE,
        "sources": refs,
        "note": (
            "国土数値情報（行政区域データ）の2025年1月1日時点の境界。政令指定都市は区ごと。所属未定地は除く。"
            f"表示用に線を間引いている（許容誤差 {TOLERANCE['boundary']}度、小さな島は省く）ので、隣どうしの境目に"
            "わずかなすき間や重なりがある。過去の年も今の境界で表示する（合併の前の市町村の境界は使わない）。"
        ),
        "type": "FeatureCollection",
        "features": features,
    }


# ---------------------------------------------------------------- 人口集中地区


def _did_files(archive: zipfile.ZipFile, yy: str, pref: str) -> tuple[str, str]:
    shp = [n for n in archive.namelist() if n.endswith(f"A16-{yy}_{pref}_DID.shp")]
    dbf = [n for n in archive.namelist() if n.endswith(f"A16-{yy}_{pref}_DID.dbf")]
    if len(shp) != 1 or len(dbf) != 1:
        raise ValueError(f"A16-{yy}_{pref} の Shapefile が見つかりません: {archive.namelist()}")
    return shp[0], dbf[0]


def build_did(year: int) -> dict[str, Any]:
    yy = f"{year % 100:02d}"
    features = []
    refs: list[dict[str, str]] = []
    total_population = 0
    for _region, pref in PREFECTURES:

        def validate(body: bytes, pref: str = pref) -> None:
            with zipfile.ZipFile(io.BytesIO(body)) as archive:
                _did_files(archive, yy, pref)

        got: Downloaded = download(
            DID_URL.format(yy=yy, pref=pref), DID_SOURCE_ID, f"A16-{yy}_{pref}_GML.zip", validate=validate
        )
        with zipfile.ZipFile(io.BytesIO(got.body)) as archive:
            shp_name, dbf_name = _did_files(archive, yy, pref)
            cpg = [n for n in archive.namelist() if n.endswith("_DID.cpg")]
            encoding = "cp932"
            if cpg and archive.read(cpg[0]).decode("ascii").strip().upper().replace("-", "") == "UTF8":
                encoding = "utf-8"
            shapes = _read_shp_polygons(archive.read(shp_name), archive.read(shp_name.removesuffix(".shp") + ".shx"))
            rows = _read_dbf(archive.read(dbf_name), encoding)
        if len(shapes) != len(rows):
            raise ValueError(f"A16-{yy}_{pref}：形と属性の数が合いません")
        refs.append(source_ref(DID_SOURCE_ID, got, f"A16-{yy}_{pref}_DID"))
        for polygons, row in zip(shapes, rows):
            cleaned = _clean_polygons(polygons, "did")
            if not cleaned:
                continue
            # 属性：A16_002 その年の市区町村コード、A16_003 市区町村名、A16_005 人口（2010年は小数の形で入っている）
            if row["A16_003"] == "所属未定地":
                continue  # 人口0の所属未定地（2015年の千葉県など）
            code = row["A16_002"]
            if len(code) != 5 or not code.startswith(pref):
                raise ValueError(f"A16-{yy}_{pref}：市区町村コードが想定と違います: {code}")
            population = round(float(row["A16_005"]))
            total_population += population
            props: dict[str, Any] = {"code": f"JP-{code}", "name": row["A16_003"], "population": population}
            features.append(
                {"type": "Feature", "properties": props, "geometry": {"type": "MultiPolygon", "coordinates": cleaned}}
            )
    if not features:
        raise ValueError(f"{year}年の人口集中地区がありません")
    return {
        "id": f"jp.did_{year}",
        "title": f"人口集中地区（{year}年国勢調査、関東・関西・九州とほかの8道県）",
        "kind": "fact",
        "referenceDate": f"{year}-10-01",
        "sources": refs,
        "note": (
            f"国勢調査（{year}年10月1日）の人口集中地区（人口密度が1km²あたり4,000人以上の基本単位区が隣り合い、"
            "合わせて人口5,000人以上になる地域）。表示用に線を間引いている"
            f"（許容誤差 {TOLERANCE['did']}度）。"
            + f"人口の合計は {total_population:,}人。市区町村コードと名前はその年のもの（合併の前の市町村を含む）。"
        ),
        "type": "FeatureCollection",
        "features": features,
    }


# ---------------------------------------------------------------- 背景地図のタイル


def _check_png(body: bytes) -> None:
    if not body.startswith(b"\x89PNG\r\n\x1a\n"):
        raise ValueError("PNG の画像ではありません")


def build_basemap() -> dict[str, Any]:
    """地理院タイルの URL と出典。見本のタイル（ズーム10の宝塚市付近）が取れることを確かめる。"""
    refs = []
    for name, template in (("pale", PALE_TILES), ("dem_png", DEM_TILES)):
        url = template.format(z=10, x=897, y=403)
        got = download(url, TILE_SOURCE_ID, f"{name}_10_897_403.png", validate=_check_png)
        refs.append(source_ref(TILE_SOURCE_ID, got, f"{name}（見本：{{z}}/{{x}}/{{y}} = 10/897/403）"))
    return {
        "id": "jp.gsi_basemap",
        "title": "背景地図（地理院タイル：淡色地図、標高タイル）",
        "kind": "fact",
        "referenceDate": refs[0]["accessedOn"],
        "sources": refs,
        "note": (
            "画面がその場で国土地理院のサーバーから読み込む（リポジトリには置かない）。地図は今の姿で、"
            "過去の年を表示しても背景は今の地図のまま。標高タイルは地形の起伏（3D）に使う。"
        ),
        "tiles": {
            "pale": {"url": PALE_TILES, "minZoom": 5, "maxZoom": 18, "tileSize": 256},
            "dem": {"url": DEM_TILES, "minZoom": 1, "maxZoom": 14, "tileSize": 256, "encoding": "gsi_dem_png"},
        },
        "attribution": "地理院タイル",
        "attributionUrl": TILE_LIST_URL,
        # 淡色地図のズームレベル5〜8（小縮尺地図）を使うときに合わせて明示する出所（地理院タイル一覧の備考の文面）
        "smallScaleAttribution": SMALL_SCALE_ATTRIBUTION,
    }


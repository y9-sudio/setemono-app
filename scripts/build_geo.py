"""地図ビュー（P6）の形のデータを data/countries/jp/geo/ に書き出す。

形は packages/schema の GeoLayerSchema（GeoJSON の FeatureCollection に、出典などの項目を足したもの）。
ファイルが大きいので、1つの地物を1行に書く（Prettier の対象から外している。.prettierignore）。

使い方（リポジトリのルートで）:
    .venv/bin/python scripts/build_geo.py
    .venv/bin/python scripts/build_geo.py --refresh  # 保存済みの生データを使わずに取り直す
"""

from __future__ import annotations

import argparse
import json
import pathlib
import sys
from typing import Any

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from toki_data import common, fetch_jp_ksj_geo  # noqa: E402

OUT_DIR = common.ROOT / "data" / "countries" / "jp" / "geo"


def _dump(layer: dict[str, Any]) -> str:
    """地物を1行ずつに書く（全体を整形すると数百万行になるため）。"""
    head = {k: v for k, v in layer.items() if k != "features"}
    text = json.dumps(head, ensure_ascii=False, indent=2)
    lines = [json.dumps(f, ensure_ascii=False, separators=(",", ":")) for f in layer.get("features", [])]
    if "features" not in layer:
        return text + "\n"
    body = ",\n    ".join(lines)
    return text[:-2] + ',\n  "features": [\n    ' + body + "\n  ]\n}\n"


def main() -> int:
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[attr-defined]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="保存済みの生データを使わずに取り直す")
    args = parser.parse_args()
    common.set_refresh(args.refresh)
    registry = json.loads(common.SOURCES_JSON.read_text(encoding="utf-8"))
    known = {record["id"] for record in registry["sources"]}

    layers: list[tuple[str, dict[str, Any]]] = [
        ("basemap.json", fetch_jp_ksj_geo.build_basemap()),
        ("municipal_boundaries.json", fetch_jp_ksj_geo.build_boundaries()),
    ]
    layers += [(f"did_{year}.json", fetch_jp_ksj_geo.build_did(year)) for year in fetch_jp_ksj_geo.DID_YEARS]
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for name, layer in layers:
        for ref in layer["sources"]:
            if ref["sourceId"] not in known:
                raise SystemExit(f"{layer['id']}: 出典台帳にない出典IDです: {ref['sourceId']}")
        path = OUT_DIR / name
        text = _dump(layer)
        json.loads(text)  # 書いた形が JSON として読めることを確かめる
        path.write_text(text, encoding="utf-8", newline="\n")
        count = len(layer.get("features", []))
        print(f"書き出し: {path.relative_to(common.ROOT)}（{count}件、{len(text.encode('utf-8')) / 1e6:.2f}MB）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

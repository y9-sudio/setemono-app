"""場所ごとの時系列の表を data/countries/<国>/place_tables/ に書き出す（P5）。

形は packages/schema の PlaceSeriesTableSchema。住宅購入のズームインで、どこで買うかを比べるための
市区町村の住宅地の地価と、都道府県の住宅の建築単価。

使い方（リポジトリのルートで）:
    .venv/bin/python scripts/build_place_tables.py
    .venv/bin/python scripts/build_place_tables.py --refresh  # 保存済みの生データを使わずに取り直す
"""

from __future__ import annotations

import argparse
import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from toki_data import (  # noqa: E402
    common,
    fetch_jp_building_cost,
    fetch_jp_ksj_land_price,
    fetch_jp_town_industry,
)

BUILDERS = [
    fetch_jp_ksj_land_price.build_place_tables,
    fetch_jp_building_cost.build_place_tables,
    fetch_jp_town_industry.build_place_tables,
]

POINT = re.compile(
    r'\{\n\s*"year": (\d+),\n\s*"value": ([-0-9.e+]+),\n\s*"kind": "([a-z]+)"\n\s*\}'
)


def _dump(table: dict[str, object]) -> str:
    """点（年・値・種類）を1行に収めて書く（ファイルを小さくするため。Prettier の整形とも合う）。"""
    text = json.dumps(table, ensure_ascii=False, indent=2) + "\n"
    return POINT.sub(r'{ "year": \1, "value": \2, "kind": "\3" }', text)


def main() -> int:
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[attr-defined]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="保存済みの生データを使わずに取り直す")
    args = parser.parse_args()
    common.set_refresh(args.refresh)
    registry = json.loads(common.SOURCES_JSON.read_text(encoding="utf-8"))
    known = {record["id"] for record in registry["sources"]}

    for build in BUILDERS:
        for table in build():
            for ref in table["sources"]:
                if ref["sourceId"] not in known:
                    raise SystemExit(f"{table['id']}: 出典台帳にない出典IDです: {ref['sourceId']}")
            place_prefix, name = table["id"].split(".", 1)
            path = common.series_dir(place_prefix) / "place_tables" / f"{name}.json"
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(_dump(table), encoding="utf-8", newline="\n")
            print(f"書き出し: {path.relative_to(common.ROOT)}（{len(table['places'])}か所）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

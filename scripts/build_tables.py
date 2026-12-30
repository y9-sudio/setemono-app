"""断面の表（ある1年の、分け方ごとの値）を data/countries/<国>/tables/ に書き出す（P4）。

形は packages/schema の CrossSectionTableSchema。賃金構造基本統計調査の年収（P4・P5・P21）、
国勢調査の年齢別の最終学歴（P11）、産業連関表の輸出が生んだ付加価値（P21）。

使い方（リポジトリのルートで）:
    .venv/bin/python scripts/build_tables.py
    .venv/bin/python scripts/build_tables.py --refresh  # 保存済みの生データを使わずに取り直す
"""

from __future__ import annotations

import argparse
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from toki_data import (  # noqa: E402
    common,
    fetch_jp_census_education,
    fetch_jp_input_output,
    fetch_jp_wage_structure,
)

MODULES = [fetch_jp_wage_structure, fetch_jp_census_education, fetch_jp_input_output]


def main() -> int:
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[attr-defined]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="保存済みの生データを使わずに取り直す")
    args = parser.parse_args()
    common.set_refresh(args.refresh)
    registry = json.loads(common.SOURCES_JSON.read_text(encoding="utf-8"))
    known = {record["id"] for record in registry["sources"]}

    for module in MODULES:
        for table in module.build_tables():
            for ref in table["sources"]:
                if ref["sourceId"] not in known:
                    raise SystemExit(f"{table['id']}: 出典台帳にない出典IDです: {ref['sourceId']}")
            place_prefix, name = table["id"].split(".", 1)
            path = common.series_dir(place_prefix) / "tables" / f"{name}.json"
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(
                json.dumps(table, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n"
            )
            print(f"書き出し: {path.relative_to(common.ROOT)}（{len(table['rows'])}行）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

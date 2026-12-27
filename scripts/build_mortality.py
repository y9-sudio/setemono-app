"""年齢別の死亡率（主人公の寿命の判定に使う）を取得・整形して data/countries/jp/mortality.json に書き出す。

使い方（リポジトリのルートで）:
    .venv/bin/python scripts/build_mortality.py            # 保存済みの生データがあればそれを使う
    .venv/bin/python scripts/build_mortality.py --refresh  # すべて取り直す

形は packages/schema の MortalityTableSchema。1年を1行に書く（差分を見やすくするため。Prettier の対象から外している）。
"""

from __future__ import annotations

import argparse
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from toki_data import common, fetch_jp_mortality  # noqa: E402

OUT = common.ROOT / "data" / "countries" / "jp" / "mortality.json"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="保存済みの生データを使わずに取り直す")
    args = parser.parse_args()
    common.set_refresh(args.refresh)
    table = fetch_jp_mortality.build()
    years = table["years"]
    assert isinstance(years, list)
    lines = ",\n".join("    " + json.dumps(row, ensure_ascii=False) for row in years)
    text = json.dumps({**table, "years": "@years"}, ensure_ascii=False, indent=2)
    text = text.replace('"@years"', "[\n" + lines + "\n  ]") + "\n"
    OUT.write_text(text, encoding="utf-8", newline="\n")
    print(f"書き出し: {OUT.relative_to(common.ROOT)}  {years[0]['year']}〜{years[-1]['year']}年")
    for row in years:
        if row["year"] in (1985, 2025, 2026, 2070, 2100):
            rates = row["rates"]
            print(row["year"], row["kind"], {age: rates[age - 65] for age in (65, 75, 85, 95, 104)})


if __name__ == "__main__":
    main()

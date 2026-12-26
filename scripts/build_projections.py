"""公式の将来推計人口を取得・整形して、data/ の projections/ に書き出す（P7：未来シナリオ）。

使い方（リポジトリのルートで）:
    .venv/bin/python scripts/build_projections.py            # 保存済みの生データがあればそれを使う
    .venv/bin/python scripts/build_projections.py --refresh  # すべて取り直す

出力（形は packages/schema の ProjectionSeriesSchema）:
- data/countries/jp/projections/<指標名>.<推計>.json：社人研の全国推計（出生中位・高位・低位）
- data/regions/jp-hanshin/projections/<指標名>.<推計>.json：社人研の地域別推計（宝塚市）
- data/countries/us/projections/<指標名>.<推計>.json：国連 WPP 2024 の中位推計

推計と未来シナリオの対応（楽観・標準・悲観）は data/scenarios/ に書く。
"""

from __future__ import annotations

import argparse
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from toki_data import common, fetch_projections  # noqa: E402

OUT_DIRS = {
    "JP": common.ROOT / "data" / "countries" / "jp" / "projections",
    "US": common.ROOT / "data" / "countries" / "us" / "projections",
    "JP-28214": common.ROOT / "data" / "regions" / "jp-hanshin" / "projections",
}


def write(projection: fetch_projections.ProjectionSeries) -> pathlib.Path:
    out_dir = OUT_DIRS[projection.series.place]
    out_dir.mkdir(parents=True, exist_ok=True)
    name = projection.base_indicator.split(".", 1)[1]
    path = out_dir / f"{name}.{projection.variant}.json"
    path.write_text(
        json.dumps(projection.to_json(), ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    return path


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="保存済みの生データを使わずに取り直す")
    args = parser.parse_args()
    common.set_refresh(args.refresh)
    projections = [
        *fetch_projections.build_japan(),
        *fetch_projections.build_regions(),
        *fetch_projections.build_us(),
    ]
    for projection in projections:
        path = write(projection)
        first, last = projection.series.points[0], projection.series.points[-1]
        print(f"書き出し: {path.relative_to(common.ROOT)}  {first[0]}年 {first[1]} 〜 {last[0]}年 {last[1]}")


if __name__ == "__main__":
    main()

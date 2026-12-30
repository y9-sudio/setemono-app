"""中国・韓国・ドイツと日本の「先行・遅れ」を過去のデータで調べ、data/comparisons/lead_lag.json に書き出す（P19）。

使い方（リポジトリのルートで。指標は先に scripts/build_indicators.py で作っておく）:
    .venv/bin/python scripts/build_lead_lag.py

- 調べ方と基準は、アメリカ → 日本の波及ルール（scripts/build_spillover.py、toki_data/spillover.py）と同じ。
- 比べて学ぶための値で、日本の未来の計算には使わない（波及ルールではない）。
- 遅れ（lagYears）は、正なら相手の国が先行、負なら日本が先行。形は packages/schema の LeadLagListSchema。
"""

from __future__ import annotations

import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from toki_data import spillover  # noqa: E402
from toki_data.common import ROOT  # noqa: E402

COUNTRIES = ("CN", "KR", "DE")
# 4か国に同じ定義（世界銀行など）の系列があるもの
TRENDS = {
    "aging_rate": "高齢化率",
    "working_age_share": "生産年齢人口の割合",
    "total_fertility_rate": "合計特殊出生率の低下",
    "internet_users": "インターネット利用率",
    "mobile_subscriptions": "携帯電話の契約数",
}
OUT = ROOT / "data" / "comparisons" / "lead_lag.json"


def _load(place: str, name: str) -> dict:
    path = ROOT / "data" / "countries" / place.lower() / "indicators" / f"{name}.json"
    return json.loads(path.read_text(encoding="utf-8"))


def _facts(series: dict) -> dict[int, float]:
    return {point["year"]: point["value"] for point in series["points"] if point["kind"] == "fact"}


def main() -> int:
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[attr-defined]
    items = []
    for place in COUNTRIES:
        for name, trend in TRENDS.items():
            japan, other = _load("JP", name), _load(place, name)
            result = spillover.estimate_lag(_facts(japan), _facts(other))
            if result is None:
                print(f"{place} {trend}: 比べられる期間が足りない（書き出さない）")
                continue
            refs: list[dict] = []
            for ref in [*japan["sources"], *other["sources"]]:
                if ref not in refs:
                    refs.append(ref)
            best = result.best
            items.append(
                {
                    "country": place,
                    "trend": trend,
                    "japanIndicator": japan["id"],
                    "otherIndicator": other["id"],
                    "lagYears": {"estimate": best.lag, "min": result.lag_min, "max": result.lag_max},
                    "fit": result.strength,
                    "comparedYears": {"from": best.first_year, "to": best.last_year},
                    "verified": result.verified,
                    "sources": refs,
                }
            )
            verdict = "確かめられた" if result.verified else "、".join(result.reasons)
            print(f"{place} {trend}: {best.lag}年（{result.lag_min}〜{result.lag_max}）R2 {best.r2:.2f} {verdict}")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        json.dumps({"items": items}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n"
    )
    print(f"書き出し: {OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

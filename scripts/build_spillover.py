"""波及ルール（アメリカ → 日本）の候補の遅れを検証し、data/spillover/ に書き出す（P2）。

使い方（リポジトリのルートで。指標は先に scripts/build_indicators.py で作っておく）:
    .venv/bin/python scripts/build_spillover.py

- data/spillover/<ルールID>.json：波及ルール（SpilloverRule）。基準を満たしたものだけ verified: true
- data/spillover/VERIFICATION.md：検証の結果の一覧（自動生成。手で編集しない）

候補は 2026-12-04 に承認された12本。検証の方法と基準は scripts/toki_data/spillover.py の説明を参照。
データがそろっていない候補はルールのファイルを作らず、一覧に「データ待ち」と書く。
"""

from __future__ import annotations

import json
import pathlib
import sys
from dataclasses import dataclass

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from toki_data import spillover  # noqa: E402
from toki_data.common import ROOT  # noqa: E402

OUT_DIR = ROOT / "data" / "spillover"
INDICATORS = ROOT / "data" / "countries"


@dataclass(frozen=True)
class Candidate:
    key: str  # ルールID の後半（us-jp.<key>）
    trend: str
    hypothesis: str  # 承認時の仮説（向き）
    jp: str  # 日本の指標ID
    us: str  # アメリカの指標ID
    note: str = ""


CANDIDATES = [
    Candidate("aging_rate", "高齢化率", "日本が先行", "jp.aging_rate", "us.aging_rate"),
    Candidate(
        "working_age_share", "生産年齢人口の割合", "日本が先行", "jp.working_age_share", "us.working_age_share"
    ),
    Candidate(
        "total_fertility_rate",
        "合計特殊出生率の低下",
        "日本が先行",
        "jp.total_fertility_rate",
        "us.total_fertility_rate",
    ),
    Candidate("internet_users", "インターネット利用率", "ほぼ同時", "jp.internet_users", "us.internet_users"),
    Candidate(
        "mobile_subscriptions", "携帯電話の契約数", "要検証", "jp.mobile_subscriptions", "us.mobile_subscriptions"
    ),
    Candidate("female_lfpr", "女性の労働力率", "アメリカが先行", "jp.female_lfpr", "us.female_lfpr"),
    Candidate(
        "services_employment_share",
        "サービス業で働く人の割合",
        "アメリカが先行",
        "jp.services_employment_share",
        "us.services_employment_share",
    ),
    Candidate(
        "industry_employment_share",
        "工業で働く人の割合の低下",
        "アメリカが先行",
        "jp.industry_employment_share",
        "us.industry_employment_share",
        "承認時は「製造業」。日米で同じ定義の長期系列が OECD の「工業（建設業を含む）」しかないため、それで検証した。",
    ),
    Candidate(
        "university_enrollment",
        "大学進学率",
        "アメリカが先行",
        "jp.university_enrollment_rate",
        "us.college_enrollment_rate",
        "日米で分母の定義が違う（日本は3年前の中学校卒業者、アメリカはその年の高校卒業者）。",
    ),
    Candidate("ecommerce_share", "EC化率", "アメリカが先行", "jp.ecommerce_share", "us.ecommerce_share"),
    Candidate("car_ownership", "人口あたりの自動車保有台数", "アメリカが先行", "jp.car_ownership", "us.car_ownership"),
    Candidate(
        "one_person_household_share",
        "一人暮らし世帯の割合",
        "アメリカが先行",
        "jp.one_person_household_share",
        "us.one_person_household_share",
        "日本は5年ごとの国勢調査。",
    ),
]


def _load(indicator_id: str) -> dict | None:
    country, name = indicator_id.split(".", 1)
    path = INDICATORS / country / "indicators" / f"{name}.json"
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def _values(series: dict) -> dict[int, float]:
    return {point["year"]: point["value"] for point in series["points"] if point["kind"] == "fact"}


def _evidence(*series: dict) -> list[dict]:
    refs: list[dict] = []
    for item in series:
        for ref in item["sources"]:
            if ref not in refs:
                refs.append(ref)
    return refs


def _lag_text(lag: int) -> str:
    if lag > 0:
        return f"アメリカが {lag} 年先行"
    if lag < 0:
        return f"日本が {-lag} 年先行"
    return "同時"


def main() -> int:
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[attr-defined]
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for old in OUT_DIR.glob("us-jp.*.json"):
        old.unlink()

    rows: list[str] = []
    for candidate in CANDIDATES:
        rule_id = f"us-jp.{candidate.key}"
        jp, us = _load(candidate.jp), _load(candidate.us)
        missing = [i for i, s in ((candidate.jp, jp), (candidate.us, us)) if s is None]
        if jp is None or us is None:
            rows.append(
                f"| `{rule_id}` | {candidate.trend} | {candidate.hypothesis} | データ待ち（{'、'.join(f'`{m}`' for m in missing)} がない。data/TODO.md） | — | — | — | — | — |"
            )
            continue
        result = spillover.estimate_lag(_values(jp), _values(us))
        if result is None:
            rows.append(
                f"| `{rule_id}` | {candidate.trend} | {candidate.hypothesis} | 比べられる期間が足りない | — | — | — | — | 対象外 |"
            )
            continue
        best = result.best
        rule = {
            "id": rule_id,
            "from": "US",
            "to": "JP",
            "trend": candidate.trend,
            "lagYears": {"estimate": best.lag, "min": result.lag_min, "max": result.lag_max},
            "strength": result.strength,
            "affects": [{"layer": "country", "indicator": candidate.jp}],
            "evidence": _evidence(jp, us),
            "verified": result.verified,
        }
        path = OUT_DIR / f"{rule_id}.json"
        path.write_text(json.dumps(rule, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
        print(f"書き出し: {path.relative_to(ROOT)}")
        verdict = "有効" if result.verified else "無効：" + "、".join(result.reasons)
        note = f"（{candidate.note}）" if candidate.note else ""
        rows.append(
            f"| `{rule_id}` | {candidate.trend}{note} | {candidate.hypothesis} | {_lag_text(best.lag)} | "
            f"{result.lag_min}〜{result.lag_max} | {best.r2:.2f} | {best.first_year}〜{best.last_year}（{best.points}点） | "
            f"{best.rmse:.3g} | {verdict} |"
        )

    report = [
        "# 波及ルールの検証結果（自動生成）",
        "",
        "このファイルは `scripts/build_spillover.py` が作る。手で編集しない。",
        "",
        "## 方法（2026-12-04 承認の基準）",
        "",
        "- アメリカの系列を L 年ずらして日本の系列と比べ、差（RMSE）がいちばん小さくなる L を遅れの推定値とする。L が正ならアメリカが先行、負なら日本が先行。",
        f"- 遅れの範囲（min〜max）は、RMSE が最小値の {spillover.RANGE_FACTOR} 倍以内に収まる L の最小〜最大。探索範囲は ±{spillover.MAX_LAG} 年。",
        f"- 有効にする条件：比べられる期間が {spillover.MIN_SPAN_YEARS} 年以上（点は {spillover.MIN_POINTS} つ以上）、遅れの幅が {spillover.MAX_RANGE_WIDTH} 年以内、決定係数が {spillover.MIN_R2} 以上、推定値が探索範囲の端でない。",
        "- strength は決定係数（0 未満は 0）。",
        "- 値の水準をそのまま比べる。定義の違う系列は、水準のずれがそのまま当てはまりの悪さに出る。",
        "",
        "## 承認済みの判断（2026-12-04）",
        "",
        "- 判定の基準は変えない。「有効」のルールだけを史実の計算に使う。",
        "- 「無効」のルールは `verified: false` のまま残し、架空波及シミュレーション（P7）では遅れと強さを自分で設定して使えるようにする。",
        "- 「データ待ち」の候補は、データがそろったら同じ基準で検証する。",
        "",
        "## 結果",
        "",
        "| ルール | 分野 | 承認時の仮説 | 推定 | 遅れの範囲（年） | 決定係数 | 比べた期間 | RMSE | 判定 |",
        "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
        *rows,
        "",
    ]
    (OUT_DIR / "VERIFICATION.md").write_text("\n".join(report), encoding="utf-8", newline="\n")
    print(f"書き出し: {(OUT_DIR / 'VERIFICATION.md').relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

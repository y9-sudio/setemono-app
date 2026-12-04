"""波及ルールの遅れの検証（P2、2026-12-04 承認の基準）。

アメリカの系列を L 年ずらして日本の系列と比べ、差（RMSE）がいちばん小さくなる L を遅れの推定値とする。
L が正ならアメリカが先行（日本の t 年の値 ≒ アメリカの t−L 年の値）、負なら日本が先行。

- 遅れの範囲（min〜max）：RMSE が最小値の 1.25 倍以内に収まる L の最小〜最大
- 比べられる年数：ずらしたあとに両方に値がある年の、最初の年から最後の年までの年数（5年ごとの統計にも
  使えるように、点の数ではなく期間で数える。ただし点は5つ以上必要）
- 当てはまりの良さ：決定係数 R² = 1 − Σ(日本 − ずらしたアメリカ)² ／ Σ(日本 − 日本の平均)²
- 有効にする条件：比べられる年数が15年以上、遅れの幅（max − min）が10年以内、R² が 0.7 以上、
  推定値が探索範囲の端でないこと
- strength（どれだけ同じ形で届くか）：R²（0 未満は 0）を小数第2位で丸めた値

計算は決定論的（同じデータなら同じ結果）。RMSE が同じ L が複数あるときは、|L| が小さいほう、
次に L が小さいほうを選ぶ。
"""

from __future__ import annotations

import math
from dataclasses import dataclass

MAX_LAG = 40
MIN_SPAN_YEARS = 15
MIN_POINTS = 5
RANGE_FACTOR = 1.25
MAX_RANGE_WIDTH = 10
MIN_R2 = 0.7


@dataclass(frozen=True)
class LagFit:
    lag: int
    rmse: float
    r2: float
    points: int
    first_year: int
    last_year: int

    @property
    def span_years(self) -> int:
        return self.last_year - self.first_year + 1


@dataclass(frozen=True)
class LagResult:
    best: LagFit
    lag_min: int
    lag_max: int
    verified: bool
    reasons: tuple[str, ...]  # 有効にできない理由（verified のときは空）

    @property
    def strength(self) -> float:
        return round(max(0.0, self.best.r2), 2)


def fit_lag(jp: dict[int, float], us: dict[int, float], lag: int) -> LagFit | None:
    """L 年ずらしたときの当てはまり。比べられる点が足りなければ None。"""
    pairs = [(year, jp[year], us[year - lag]) for year in sorted(jp) if year - lag in us]
    if len(pairs) < MIN_POINTS:
        return None
    first, last = pairs[0][0], pairs[-1][0]
    if last - first + 1 < MIN_SPAN_YEARS:
        return None
    sse = sum((j - u) ** 2 for _, j, u in pairs)
    mean = sum(j for _, j, _ in pairs) / len(pairs)
    sst = sum((j - mean) ** 2 for _, j, _ in pairs)
    r2 = 1 - sse / sst if sst > 0 else 0.0
    return LagFit(lag, math.sqrt(sse / len(pairs)), r2, len(pairs), first, last)


def estimate_lag(jp: dict[int, float], us: dict[int, float]) -> LagResult | None:
    """遅れを推定する。どの L でも比べられる点が足りなければ None。"""
    fits = [fit for lag in range(-MAX_LAG, MAX_LAG + 1) if (fit := fit_lag(jp, us, lag))]
    if not fits:
        return None
    best = min(fits, key=lambda fit: (fit.rmse, abs(fit.lag), fit.lag))
    within = [fit.lag for fit in fits if fit.rmse <= best.rmse * RANGE_FACTOR]
    lag_min, lag_max = min(within), max(within)

    reasons: list[str] = []
    if lag_max - lag_min > MAX_RANGE_WIDTH:
        reasons.append(f"遅れの幅が {lag_max - lag_min} 年（基準は {MAX_RANGE_WIDTH} 年以内）")
    if best.r2 < MIN_R2:
        reasons.append(f"決定係数が {best.r2:.2f}（基準は {MIN_R2} 以上）")
    if abs(best.lag) == MAX_LAG:
        reasons.append(f"推定値が探索範囲（±{MAX_LAG} 年）の端")
    return LagResult(best, lag_min, lag_max, not reasons, tuple(reasons))

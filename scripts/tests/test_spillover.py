"""scripts/toki_data/spillover.py のテスト（遅れの推定）。

実行（リポジトリのルートで）:
    .venv/bin/python -m unittest discover -s scripts/tests
"""

from __future__ import annotations

import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))

from toki_data import spillover  # noqa: E402


def logistic(year: int, midpoint: float) -> float:
    return 80 / (1 + 2.718281828 ** (-(year - midpoint) / 4))


class EstimateLagTest(unittest.TestCase):
    def test_アメリカが先行する同じ形の系列なら遅れを当てる(self) -> None:
        us = {year: logistic(year, 1980) for year in range(1960, 2026)}
        jp = {year: logistic(year, 1987) for year in range(1960, 2026)}
        result = spillover.estimate_lag(jp, us)
        assert result is not None
        self.assertEqual(result.best.lag, 7)
        self.assertTrue(result.verified)
        self.assertEqual(result.strength, 1.0)

    def test_日本が先行するときは負の遅れになる(self) -> None:
        us = {year: logistic(year, 2000) for year in range(1960, 2026)}
        jp = {year: logistic(year, 1990) for year in range(1960, 2026)}
        result = spillover.estimate_lag(jp, us)
        assert result is not None
        self.assertEqual(result.best.lag, -10)

    def test_形が合わない系列は有効にしない(self) -> None:
        us = {year: float(year - 1960) for year in range(1960, 2026)}
        jp = {year: float((year * 37) % 11) for year in range(1960, 2026)}
        result = spillover.estimate_lag(jp, us)
        assert result is not None
        self.assertFalse(result.verified)
        self.assertTrue(result.reasons)

    def test_比べられる期間が短ければ推定しない(self) -> None:
        us = {year: float(year) for year in range(2010, 2020)}
        jp = {year: float(year) for year in range(2010, 2020)}
        self.assertIsNone(spillover.estimate_lag(jp, us))

    def test_5年ごとの系列でも期間で数える(self) -> None:
        us = {year: logistic(year, 1980) for year in range(1960, 2026)}
        jp = {year: logistic(year, 1985) for year in range(1960, 2021, 5)}
        result = spillover.estimate_lag(jp, us)
        assert result is not None
        self.assertEqual(result.best.lag, 5)

    def test_同じ入力なら同じ結果になる(self) -> None:
        us = {year: logistic(year, 1980) for year in range(1960, 2026)}
        jp = {year: logistic(year, 1983) + (year % 3) * 0.1 for year in range(1960, 2026)}
        self.assertEqual(spillover.estimate_lag(jp, us), spillover.estimate_lag(jp, us))


if __name__ == "__main__":
    unittest.main()

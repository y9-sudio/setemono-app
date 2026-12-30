"""P18：国勢調査の間の年を足す条件と、目で読んだ年齢の表の検算のテスト。"""

from __future__ import annotations

import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))

from toki_data.census_age_books import three_groups  # noqa: E402
from toki_data.open_city_series import add_between  # noqa: E402

YEARS = range(1960, 1970, 5)


class AddBetweenTest(unittest.TestCase):
    base = {1960: 100.0, 1965: 110.0, 1970: 120.0}

    def test_adds_only_years_between_censuses(self) -> None:
        found = {1960: 100.0, 1961: 102.0, 1964: 108.0, 1965: 110.5, 1966: 112.0, 1970: 120.0}
        self.assertEqual(add_between(self.base, found, YEARS), {1961: 102.0, 1964: 108.0, 1966: 112.0})

    def test_skips_a_period_whose_census_value_has_another_area(self) -> None:
        found = {1960: 90.0, 1961: 92.0, 1965: 110.0, 1966: 112.0, 1970: 120.0}
        self.assertEqual(add_between(self.base, found, YEARS), {1966: 112.0})

    def test_skips_a_period_without_any_census_value(self) -> None:
        self.assertEqual(add_between(self.base, {1961: 102.0}, YEARS), {})

    def test_skips_a_period_that_jumps_to_the_next_census(self) -> None:
        found = {1960: 100.0, 1961: 95.0, 1964: 95.0, 1965: 110.0}
        self.assertEqual(add_between(self.base, found, YEARS), {})


class ThreeGroupsTest(unittest.TestCase):
    def test_sums_into_three_groups(self) -> None:
        self.assertEqual(three_groups(21, " ".join(["1"] * 21)), (3, 10, 8))
        self.assertEqual(three_groups(24, " ".join(["1"] * 21 + ["3"])), (3, 10, 8))  # 最後は年齢「不詳」

    def test_stops_on_a_misread_number(self) -> None:
        with self.assertRaises(ValueError):
            three_groups(22, " ".join(["1"] * 21))


if __name__ == "__main__":
    unittest.main()

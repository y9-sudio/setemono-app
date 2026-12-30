"""P21：街の産業と失業率・産業連関表・業種別の年収の、読み取りと計算のテスト。"""

from __future__ import annotations

import json
import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))

from toki_data import fetch_jp_input_output as io_table  # noqa: E402
from toki_data.fetch_jp_town_industry import UNEMPLOYED, merge_former, parse, percent  # noqa: E402
from toki_data.fetch_jp_wage_structure import rest_average  # noqa: E402


def response(*values: tuple[str, str]) -> bytes:
    items = [
        {
            "VALUE": {
                "@indicator": UNEMPLOYED,
                "@time": time,
                "@regionCode": "28214",
                "@isProvisional": "0",
                "$": value,
            }
        }
        for time, value in values
    ]
    return json.dumps({"GET_STATS": {"STATISTICAL_DATA": {"DATA_INF": {"DATA_OBJ": items}}}}).encode()


class TownIndustryTest(unittest.TestCase):
    def test_parse_checks_region_and_duplicates(self) -> None:
        body = response(("2015CY00", "10"), ("2020CY00", "20"))
        self.assertEqual(parse(body, "28214", (UNEMPLOYED,)), {UNEMPLOYED: {2015: 10.0, 2020: 20.0}})
        with self.assertRaises(ValueError):
            parse(body, "28202", (UNEMPLOYED,))
        with self.assertRaises(ValueError):
            parse(response(("2020CY00", "1"), ("2020CY00", "2")), "28214", (UNEMPLOYED,))

    def test_former_towns_are_summed_only_when_all_have_the_year(self) -> None:
        now = {"a": {2010: 5.0}}
        merge_former(now, [{"a": {2000: 1.0, 2005: 2.0, 2010: 9.0}}, {"a": {2005: 3.0, 2010: 9.0}}])
        self.assertEqual(now, {"a": {2005: 5.0, 2010: 5.0}})

    def test_percent_skips_years_without_the_whole(self) -> None:
        self.assertEqual(percent({2015: 1, 2020: 1}, {2020: 1}, {2015: 9, 2020: 3}), {2020: 25.0})


class InputOutputTest(unittest.TestCase):
    def rows(self, total: float) -> list[tuple[object, ...]]:
        body = [(code, title, 1.0, 2.0) for code, (_, title) in io_table.INDUSTRIES.items()]
        return [
            ("令和２年(2020年)産業連関表 最終需要項目別粗付加価値誘発額", "(単位 : 10億円)", None, None),
            (None, None, "輸出計", "合計"),
            *body,
            (None, "合計", total, 26.0),
        ]

    def test_reads_exports_and_total(self) -> None:
        rows = io_table.parse(self.rows(13.0))
        self.assertEqual(len(rows), 26)
        self.assertEqual(
            rows[4], {"dims": {"industry": "manufacturing", "demand": "exports"}, "value": 1.0}
        )

    def test_stops_when_the_total_differs(self) -> None:
        with self.assertRaises(ValueError):
            io_table.parse(self.rows(20.0))


class WageTest(unittest.TestCase):
    def test_rest_average_is_weighted_by_workers(self) -> None:
        self.assertAlmostEqual(rest_average(300, 100, 500, 20), 250)
        with self.assertRaises(ValueError):
            rest_average(300, 100, 500, 100)


if __name__ == "__main__":
    unittest.main()

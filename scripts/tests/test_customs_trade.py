"""P20：貿易統計の CSV から国別の輸出額を読み、GDP に対する割合にするところのテスト。"""

from __future__ import annotations

import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))

from toki_data.fetch_jp_customs_trade import parse_exports, share_of_gdp  # noqa: E402

CSV = """《アジア》  【年別】,,
ASIA  Calender Year Data  (a thousand yen) ,,
Years,Exp-Total,Exp-105
,,CHINA
2024 ,300 ,100
2025 ,400 ,200
"""


class CustomsTradeTest(unittest.TestCase):
    def test_reads_the_column_of_the_country(self) -> None:
        self.assertEqual(parse_exports(CSV, "105", "CHINA"), {2024: 100.0, 2025: 200.0})

    def test_stops_when_the_country_or_the_unit_differs(self) -> None:
        with self.assertRaises(ValueError):
            parse_exports(CSV, "105", "R KOREA")
        with self.assertRaises(ValueError):
            parse_exports(CSV.replace("thousand", "million"), "105", "CHINA")

    def test_share_uses_yen_and_only_years_with_gdp(self) -> None:
        self.assertEqual(share_of_gdp({2024: 100.0, 2025: 200.0}, {2024: 4_000_000.0}), {2024: 2.5})


if __name__ == "__main__":
    unittest.main()

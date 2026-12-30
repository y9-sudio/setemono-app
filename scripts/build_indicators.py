"""日本・アメリカ・地域の指標を取得・整形して data/ の indicators/ に書き出す。

P1 の主要指標（日本12本・アメリカ8本）、P2 の波及ルールの検証とマクロモデルに使う指標、
P3 の宝塚市と P12〜P14 で足した市町の指標（data/regions/<地域>/indicators/）、P4 の人生モデルの生活費に使う指標、
P5 の住宅ローンの金利の土台、P11 の1960年より前（前史）の指標。

使い方（リポジトリのルートで）:
    python -m venv .venv && .venv/bin/pip install -r scripts/requirements.txt
    .venv/bin/python scripts/build_indicators.py            # 保存済みの生データがあればそれを使う
    .venv/bin/python scripts/build_indicators.py --refresh  # すべて取り直す

書き出したあと、期間（1960〜2025年）の中で値がなかった年を一覧にして表示する（data/TODO.md の材料）。
"""

from __future__ import annotations

import argparse
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from toki_data import (  # noqa: E402
    common,
    fetch_jp_boj,
    fetch_jp_cao_municipal,
    fetch_jp_census_cities,
    fetch_jp_census_municipal,
    fetch_jp_customs_trade,
    fetch_jp_early_years,
    fetch_jp_estat,
    fetch_jp_esri_gdp,
    fetch_jp_estat_society,
    fetch_jp_hanshin_cities,
    fetch_jp_household_survey,
    fetch_jp_job_openings,
    fetch_jp_kobe_kyoto,
    fetch_jp_ksj_land_price,
    fetch_jp_land_price_early,
    fetch_jp_loan_rates,
    fetch_jp_mlit,
    fetch_jp_mof_jgb,
    fetch_jp_municipal_finance,
    fetch_jp_municipal_housing,
    fetch_jp_osaka_cities,
    fetch_jp_stat_dashboard,
    fetch_jp_takarazuka,
    fetch_jp_town_industry,
    fetch_oecd,
    fetch_us_bls,
    fetch_us_census,
    fetch_us_fhfa,
    fetch_us_frb_h15,
    fetch_pwt,
    fetch_us_nces,
    fetch_worldbank,
    fetch_worldbank_pink_sheet,
)

MODULES = {
    "worldbank": fetch_worldbank,
    "jp_estat": fetch_jp_estat,
    "jp_boj": fetch_jp_boj,
    "jp_mof_jgb": fetch_jp_mof_jgb,
    "jp_mlit": fetch_jp_mlit,
    "us_frb_h15": fetch_us_frb_h15,
    "us_bls": fetch_us_bls,
    "us_fhfa": fetch_us_fhfa,
    # P2：波及ルールの検証用
    "oecd": fetch_oecd,
    "jp_estat_society": fetch_jp_estat_society,
    "us_nces": fetch_us_nces,
    "us_census": fetch_us_census,
    # P2：マクロモデルの入力
    "worldbank_pink_sheet": fetch_worldbank_pink_sheet,
    "pwt": fetch_pwt,
    "jp_esri_gdp": fetch_jp_esri_gdp,
    # P20：海外の景気が日本に届く強さ（相手国別の輸出額の割合）
    "jp_customs_trade": fetch_jp_customs_trade,
    # P3：阪神間（宝塚市）の地域・市町村の指標
    "jp_takarazuka": fetch_jp_takarazuka,
    "jp_census_municipal": fetch_jp_census_municipal,
    "jp_ksj_land_price": fetch_jp_ksj_land_price,
    "jp_land_price_early": fetch_jp_land_price_early,  # P18：1983年より前の地価（4市だけ）
    "jp_cao_municipal": fetch_jp_cao_municipal,
    # P4：人生モデル（生活費の水準）
    "jp_household_survey": fetch_jp_household_survey,
    # P5：住宅購入のズームイン（ローンの金利の土台）
    "jp_loan_rates": fetch_jp_loan_rates,
    # P5：就職のズームイン（求人の多さ）
    "jp_job_openings": fetch_jp_job_openings,
    # 第2段階：街並みビュー（住宅の建て方・震災の住宅の被害）
    "jp_municipal_housing": fetch_jp_municipal_housing,
    # P12・P13：宝塚市のほかの舞台の市町（人口・世帯数・普通会計の決算）
    "jp_hanshin_cities": fetch_jp_hanshin_cities,
    "jp_osaka_cities": fetch_jp_osaka_cities,
    "jp_kobe_kyoto": fetch_jp_kobe_kyoto,  # P15：神戸市・京都市
    "jp_census_cities": fetch_jp_census_cities,  # P16：全国に足した41市区町
    "jp_municipal_finance": fetch_jp_municipal_finance,
    # P14：舞台の市町の、2012年からの小売業の販売額（統計ダッシュボード）
    "jp_stat_dashboard": fetch_jp_stat_dashboard,
    # P21：舞台の市区町村の失業率・第2次産業の割合・製造業で働く人（統計ダッシュボード）
    "jp_town_industry": fetch_jp_town_industry,
    # P11：1960年より前（前史）の指標
    "jp_early_years": fetch_jp_early_years,
}


def _ranges(years: list[int]) -> str:
    if not years:
        return "なし"
    parts: list[str] = []
    start = prev = years[0]
    for year in years[1:] + [None]:  # type: ignore[list-item]
        if year is not None and year == prev + 1:
            prev = year
            continue
        parts.append(f"{start}" if start == prev else f"{start}〜{prev}")
        if year is not None:
            start = prev = year
    return "、".join(parts)


def main() -> int:
    # Windows のコンソールやリダイレクト先でも日本語を出せるようにする
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[attr-defined]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="保存済みの生データを使わずに取り直す")
    parser.add_argument("--only", nargs="*", choices=sorted(MODULES), help="この取得元だけを実行する")
    args = parser.parse_args()
    common.set_refresh(args.refresh)

    registry = json.loads(common.SOURCES_JSON.read_text(encoding="utf-8"))
    known_sources = {record["id"] for record in registry["sources"]}

    failures: list[str] = []
    summary: list[tuple[str, int, int, int, str]] = []
    for name in args.only or MODULES:
        try:
            built = MODULES[name].build()
        except Exception as error:  # 1つの取得元が失敗しても、ほかは続ける
            failures.append(f"{name}: {type(error).__name__}: {error}")
            continue
        for series in built:
            for ref in series.sources:
                if ref["sourceId"] not in known_sources:
                    raise SystemExit(f"{series.id}: 出典台帳にない出典IDです: {ref['sourceId']}")
            path = common.write_series(series)
            years = [year for year, _ in series.points]
            summary.append(
                (series.id, len(years), years[0], years[-1], _ranges(series.missing_years))
            )
            print(f"書き出し: {path.relative_to(common.ROOT)}")

    print(f"\n期間 {common.YEAR_FROM}〜{common.YEAR_TO} 年のうち値がない年")
    for series_id, count, first, last, missing in sorted(summary):
        print(f"  {series_id:28} {count:3}点 {first}〜{last}  欠け: {missing}")
    if failures:
        print("\n失敗した取得元:", file=sys.stderr)
        for failure in failures:
            print(f"  {failure}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

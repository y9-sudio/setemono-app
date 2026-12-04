"""日本銀行 時系列統計データ検索サイトの API から、基準割引率および基準貸付利率（旧・公定歩合）を取る。

API：https://www.stat-search.boj.or.jp/api/v1/getDataCode（キー不要）
系列：IR01 / MADR1M（月次）。月の終わりの値で、12月の値を年末の値として使う。
API の利用規約にもとづき、高い頻度で呼ばない（ダウンロードは data/raw/ に保存して使い回す）。
"""

from __future__ import annotations

import json

from .common import Series, download, make_points, source_ref

SOURCE_ID = "jp-boj-time-series-api"
URL = (
    "https://www.stat-search.boj.or.jp/api/v1/getDataCode"
    "?format=json&lang=jp&db=IR01&code=MADR1M&startDate=195001&endDate=202612"
)


def build() -> list[Series]:
    got = download(URL, SOURCE_ID, "IR01_MADR1M.json")
    payload = json.loads(got.body)
    if payload.get("STATUS") != 200:
        raise RuntimeError(f"日本銀行 API の応答がエラーです: {payload.get('MESSAGE')}")
    (result,) = payload["RESULTSET"]
    if result["SERIES_CODE"] != "MADR1M" or result["FREQUENCY"] != "MONTHLY":
        raise ValueError("想定した系列（MADR1M、月次）ではありません")
    if result["UNIT_J"] != "年％":
        raise ValueError(f"単位が想定と違います: {result['UNIT_J']}")

    december: dict[int, float] = {}
    for date, value in zip(result["VALUES"]["SURVEY_DATES"], result["VALUES"]["VALUES"]):
        if value is not None and date % 100 == 12:
            december[date // 100] = float(value)
    points, missing = make_points(december)
    return [
        Series(
            id="jp.basic_discount_rate",
            place="JP",
            title="基準割引率および基準貸付利率（旧・公定歩合）",
            unit="%（年率）",
            period="calendar_year",
            aggregation="end_of_period",
            price_basis={"kind": "nominal"},
            points=points,
            sources=[
                source_ref(
                    SOURCE_ID,
                    got,
                    f"IR01 / MADR1M（{result['NAME_OF_TIME_SERIES_J']}、月次）の12月の値",
                )
            ],
            note="日本銀行の系列名は「基準割引率および基準貸付利率」（従来「公定歩合」として掲載されていたもの）。月次系列の12月の値。",
            missing_years=missing,
        )
    ]

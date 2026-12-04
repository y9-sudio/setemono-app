"""BLS の Public Data API から、アメリカの失業率と消費者物価指数（CPI-U）の年平均を作る。

- 失業率：LNU04000000（Current Population Survey、16歳以上、季節調整なし）の年平均（period M13）
- CPI：CUUR0000SA0（CPI-U、全米都市平均、総合、季節調整なし、1982〜84年＝100）の年平均（period M13）

API キーは不要（v1）。キーを使う v2 にしたいときは、環境変数 BLS_API_KEY を自分の端末だけで設定する。
キーは HTTP のヘッダーではなくリクエストの本文で送る仕様のため、リポジトリや共有の環境設定には置かない。
v1 は1回の問い合わせで10年分まで、1日あたりの回数にも上限がある。
"""

from __future__ import annotations

import json
import os

from .common import YEAR_FROM, YEAR_TO, Downloaded, Series, download, make_points, source_ref

SOURCE_ID = "us-bls"
SERIES = {"LNU04000000": "unemployment_rate", "CUUR0000SA0": "cpi"}


def _check_response(body: bytes) -> None:
    payload = json.loads(body)
    if payload.get("status") != "REQUEST_SUCCEEDED":
        raise RuntimeError(f"BLS API の応答がエラーです: {payload.get('message')}")


def _fetch_all() -> tuple[dict[str, dict[int, float]], list[Downloaded]]:
    key = os.environ.get("BLS_API_KEY")
    version = "v2" if key else "v1"
    url = f"https://api.bls.gov/publicAPI/{version}/timeseries/data/"
    values: dict[str, dict[int, float]] = {code: {} for code in SERIES}
    downloads: list[Downloaded] = []
    for start in range(YEAR_FROM, YEAR_TO + 1, 10):
        end = min(start + 9, YEAR_TO)
        body: dict[str, object] = {
            "seriesid": list(SERIES),
            "startyear": str(start),
            "endyear": str(end),
            "annualaverage": True,
        }
        if key:
            body["registrationkey"] = key
        got = download(
            url,
            SOURCE_ID,
            f"{'_'.join(SERIES)}_{start}-{end}.json",
            data=json.dumps(body).encode(),
            headers={"Content-Type": "application/json"},
            validate=_check_response,
        )
        payload = json.loads(got.body)
        for item in payload["Results"]["series"]:
            for row in item["data"]:
                if row["period"] == "M13":
                    values[item["seriesID"]][int(row["year"])] = float(row["value"])
        downloads.append(got)
    return values, downloads


def build() -> list[Series]:
    values, downloads = _fetch_all()
    # 取得日は、いちばん新しくダウンロードした日にする
    latest = max(downloads, key=lambda d: d.retrieved_on)
    out: list[Series] = []

    points, missing = make_points(values["LNU04000000"])
    out.append(
        Series(
            id="us.unemployment_rate",
            place="US",
            title="失業率",
            unit="%",
            period="calendar_year",
            aggregation="annual_average",
            price_basis={"kind": "not_applicable"},
            points=points,
            sources=[
                source_ref(
                    SOURCE_ID,
                    latest,
                    "LNU04000000（Unemployment Rate, 16 years and over, not seasonally adjusted）の年平均",
                )
            ],
            note="BLS の Current Population Survey（家計調査）による。",
            missing_years=missing,
        )
    )

    points, missing = make_points(values["CUUR0000SA0"])
    out.append(
        Series(
            id="us.cpi",
            place="US",
            title="消費者物価指数（CPI-U、総合）",
            unit="指数",
            period="calendar_year",
            aggregation="annual_average",
            price_basis={"kind": "not_applicable"},
            index_base={"period": "1982/1984", "value": 100},
            points=points,
            sources=[
                source_ref(
                    SOURCE_ID,
                    latest,
                    "CUUR0000SA0（CPI-U, U.S. city average, all items, not seasonally adjusted）の年平均",
                )
            ],
            note="全米都市平均・総合・季節調整なし。",
            missing_years=missing,
        )
    )
    return out

"""未来シナリオ（楽観・標準・悲観）と、改変世界モードの分岐点を data/scenarios/ に書き出す（P7）。

使い方（リポジトリのルートで）:
    .venv/bin/python scripts/build_scenarios.py

ここに書くのはゲームのシナリオ上の仮定（scenario）と、史実と違う世界の仮定（counterfactual）で、事実ではない
（ルール2）。出典はいらないが、人口の推計の種類は data/<…>/projections/ の公式推計を指し、分岐点は出典つきの
事実カード（scripts/build_event_cards.py）を指す。仮定の数字の考え方は packages/engine/src/scenario/DESIGN.md。
形は packages/schema の ScenarioDefinitionSchema・BranchPointListSchema。
"""

from __future__ import annotations

import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from toki_data.common import ROOT  # noqa: E402

OUT_DIR = ROOT / "data" / "scenarios"

COMMON_POLICY = {"adjustment": 0.2, "floor": 0.0}
COMMON_ANCHOR = {"JP": 2.0, "US": 2.0, "CN": 2.0, "KR": 2.0, "DE": 2.0}
COMMON_ASSUMPTIONS = [
    "経済（成長・物価・失業・金利）は、史実に当てはめたマクロモデル（P2）で計算する。",
    "政策金利は、毎年、中立の金利（中立の実質金利＋期待物価上昇率）との差を2割ずつ縮める（下限0%）。",
    "長い目で見た物価上昇率は日米とも2%とする（史実への当てはめの値は1960〜2025年の平均の物価の勢いで、日本は約3.1%）。期待物価上昇率は、毎年少しずつここに近づく。",
    "生産年齢人口の伸びは、公式の将来推計人口の伸びを2025年の実績の水準につないで使う。",
    "アメリカの人口は、3本のシナリオとも国連の中位推計（World Population Prospects 2024）を使う。",
    "中国・韓国・ドイツの人口も、3本とも国連の中位推計を使う。経済は、史実に当てはめた小さなモデルで、アメリカの生産性・景気と原油価格を受け取って計算する（長い目で見た物価上昇率は3か国とも2%）。3か国だけの事情による景気の動きは、日本からの輸出の割合（2025年の実績のまま）に応じて日本に届く。この3本のシナリオでは、そうした動きは起きないものとする。",
]

SCENARIOS = [
    {
        "id": "standard",
        "title": "標準",
        "kind": "scenario",
        "summary": "人口は社人研の中位推計。経済は、いまの傾向がそのまま続く。",
        "population": {"JP": "medium", "US": "medium"},
        "macro": {
            "productivityShift": {"JP": 0, "US": 0},
            "policyRate": COMMON_POLICY,
            "usdJpy": {"target": 150, "reachYear": 2030},
            "oilPrice": {"annualChange": 2.0},
            "inflationAnchor": COMMON_ANCHOR,
        },
        "assumptions": [
            "日本の人口：社人研の令和5年推計の出生中位・死亡中位。",
            "生産性の伸び：史実に当てはめた値のまま。",
            "円ドル相場：2025年の平均（約150円）のまま。",
            "原油価格：毎年2%ずつ上がる（アメリカの長い目で見た物価上昇率と同じくらいで、実質ではほぼ横ばい）。",
            *COMMON_ASSUMPTIONS,
        ],
    },
    {
        "id": "optimistic",
        "title": "楽観",
        "kind": "scenario",
        "summary": "子どもが多めに生まれ、生産性の伸びが高まる。円はやや高く、原油は落ち着く。",
        "population": {"JP": "high", "US": "medium"},
        "macro": {
            "productivityShift": {"JP": 0, "US": 0.5},
            "policyRate": COMMON_POLICY,
            "usdJpy": {"target": 130, "reachYear": 2035},
            "oilPrice": {"annualChange": 1.0},
            "inflationAnchor": COMMON_ANCHOR,
        },
        "assumptions": [
            "日本の人口：社人研の令和5年推計の出生高位・死亡中位。",
            "生産性の伸び：アメリカの基調の伸びが年0.5ポイント高くなる（日本は追いつきの式を通して同じだけ高まる）。",
            "円ドル相場：2035年にかけて130円まで円高になり、その後は横ばい。",
            "原油価格：毎年1%ずつ上がる。",
            *COMMON_ASSUMPTIONS,
        ],
    },
    {
        "id": "pessimistic",
        "title": "悲観",
        "kind": "scenario",
        "summary": "子どもが少なめで、生産性の伸びが鈍る。円安が進み、原油は上がり続ける。",
        "population": {"JP": "low", "US": "medium"},
        "macro": {
            "productivityShift": {"JP": 0, "US": -0.5},
            "policyRate": COMMON_POLICY,
            "usdJpy": {"target": 170, "reachYear": 2035},
            "oilPrice": {"annualChange": 4.0},
            "inflationAnchor": COMMON_ANCHOR,
        },
        "assumptions": [
            "日本の人口：社人研の令和5年推計の出生低位・死亡中位。",
            "生産性の伸び：アメリカの基調の伸びが年0.5ポイント低くなる（日本は追いつきの式を通して同じだけ低くなる）。",
            "円ドル相場：2035年にかけて170円まで円安になり、その後は横ばい。",
            "原油価格：毎年4%ずつ上がる。",
            *COMMON_ASSUMPTIONS,
        ],
    },
]

BRANCH_POINTS = {
    "kind": "counterfactual",
    "note": (
        "改変世界モードの分岐点。出来事そのものは出典つきの事実カード（eventCardId）で、"
        "「起きなかったら」「違っていたら」の変え方はゲームの仮定（counterfactual）。分岐した年から先は、"
        "国の指標（日本・アメリカ・中国・韓国・ドイツ）を、史実の値にマクロモデルで計算した差（改変した計算 − 史実の入力の計算）を足して求める。"
        "中国・韓国・ドイツの出来事は、日本からの輸出を通して日本に届く（P20）。"
    ),
    "branchPoints": [
        {
            "id": "no-first-oil-shock",
            "eventCardId": "jp-1973-oil-crisis",
            "title": "第一次石油危機が起きない",
            "summary": (
                "1973年から1974年にかけての原油の値上がり（約4倍）が起きなかったことにする。1974年以降の原油価格は、"
                "実際の値をその値上がりの分だけ割り引いた値になる。1974年の日本の物価の急騰（モデルの出来事のずれ）も外す。"
            ),
            "year": 1974,
            "kind": "counterfactual",
            "changes": [
                {"kind": "remove_jump", "input": "oil_price", "from": 1973, "to": 1974},
                {"kind": "remove_shocks", "eventCardIds": ["jp-1973-oil-crisis"]},
            ],
        },
        {
            "id": "no-plaza-accord",
            "eventCardId": "jp-1985-plaza-accord",
            "title": "プラザ合意がない（円高が進まない）",
            "summary": (
                "1985年のプラザ合意のあとの円高（1985年の平均の約239円から1988年の約128円へ）が起きなかったことにする。"
                "1986〜1988年は1985年の水準のまま、それより後は実際の値をその円高の分だけ円安にした値になる。"
            ),
            "year": 1986,
            "kind": "counterfactual",
            "changes": [{"kind": "remove_jump", "input": "usd_jpy", "from": 1985, "to": 1988}],
        },
        {
            "id": "earlier-bubble-tightening",
            "eventCardId": "jp-1989-discount-rate-hikes",
            "title": "バブル期の利上げが1年早い",
            "summary": (
                "1989〜1990年の公定歩合の引き上げを1年早める。1988年の末に4.25%（実際は1989年の末の水準）、"
                "1989年の末に6.0%（実際は1990年の末の水準）にする。"
            ),
            "year": 1988,
            "kind": "counterfactual",
            "changes": [
                {"kind": "set_level", "input": "jp_policy_rate", "from": 1988, "to": 1988, "value": 4.25},
                {"kind": "set_level", "input": "jp_policy_rate", "from": 1989, "to": 1989, "value": 6.0},
            ],
        },
        {
            "id": "no-global-financial-crisis",
            "eventCardId": "world-2008-global-financial-crisis",
            "title": "世界金融危機が起きない",
            "summary": "2009年の日本・アメリカ・ドイツの需要の落ち込み（モデルの出来事のずれ）を外す。金利・為替・原油は実際の値のまま。",
            "year": 2009,
            "kind": "counterfactual",
            "changes": [
                {"kind": "remove_shocks", "eventCardIds": ["world-2008-global-financial-crisis"]}
            ],
        },
        {
            "id": "no-covid-19",
            "eventCardId": "world-2020-covid-19-pandemic",
            "title": "新型コロナウイルス感染症が広がらない",
            "summary": "2020年の日本・アメリカ・中国・韓国・ドイツの需要の落ち込み（モデルの出来事のずれ）を外す。金利・為替・原油は実際の値のまま。",
            "year": 2020,
            "kind": "counterfactual",
            "changes": [{"kind": "remove_shocks", "eventCardIds": ["world-2020-covid-19-pandemic"]}],
        },
        # P20：中国・韓国・ドイツの「もしも」。輸出を通して日本にも届く
        {
            "id": "no-korean-currency-crisis",
            "eventCardId": "kr-1997-currency-crisis",
            "title": "韓国の通貨危機が起きない",
            "summary": (
                "1998年の韓国の需要の落ち込み（モデルの出来事のずれ）を外す。韓国の成長・物価・失業が変わり、"
                "日本には韓国への輸出の割合（1998年は名目GDPの0.4%ほど）の分だけ届く。"
            ),
            "year": 1998,
            "kind": "counterfactual",
            "changes": [{"kind": "remove_shocks", "eventCardIds": ["kr-1997-currency-crisis"]}],
        },
        {
            "id": "no-china-wto-accession",
            "eventCardId": "cn-2001-wto",
            "title": "中国がWTOに加盟しない",
            "summary": (
                "加盟のあとの2002〜2011年の、中国の生産性の伸びの高まり（モデルの出来事のずれ）を外す。"
                "日本には、中国の伸びが小さくなった分が、中国への輸出の割合に応じて届く。輸出の割合は実際の値のまま。"
            ),
            "year": 2002,
            "kind": "counterfactual",
            "changes": [{"kind": "remove_shocks", "eventCardIds": ["cn-2001-wto"]}],
        },
        {
            "id": "china-slump-2030",
            "eventCardId": "cn-1988-inflation-and-tightening",
            "title": "中国で大きな不況が起きる",
            "summary": (
                "1989年の引き締めのあとと同じ大きさの需要の落ち込み（モデルの設定値で約6%）が、2030年の中国で起きることにする。"
                "起きる見通しがあるという意味ではない。"
            ),
            "year": 2030,
            "kind": "counterfactual",
            "changes": [
                {
                    "kind": "repeat_shock",
                    "eventCardId": "cn-1988-inflation-and-tightening",
                    "country": "CN",
                    "target": "demand",
                    "year": 2030,
                }
            ],
        },
        {
            "id": "korea-slump-2030",
            "eventCardId": "kr-1997-currency-crisis",
            "title": "韓国で大きな不況が起きる",
            "summary": (
                "1998年の通貨危機のときと同じ大きさの需要の落ち込み（モデルの設定値で約9%）が、2030年の韓国で起きることにする。"
                "起きる見通しがあるという意味ではない。"
            ),
            "year": 2030,
            "kind": "counterfactual",
            "changes": [
                {
                    "kind": "repeat_shock",
                    "eventCardId": "kr-1997-currency-crisis",
                    "country": "KR",
                    "target": "demand",
                    "year": 2030,
                }
            ],
        },
        {
            "id": "germany-slump-2030",
            "eventCardId": "world-2008-global-financial-crisis",
            "title": "ドイツで大きな不況が起きる",
            "summary": (
                "2009年の世界金融危機のときと同じ大きさの需要の落ち込み（モデルの設定値で約4%）が、2030年のドイツだけで起きることにする。"
                "起きる見通しがあるという意味ではない。"
            ),
            "year": 2030,
            "kind": "counterfactual",
            "changes": [
                {
                    "kind": "repeat_shock",
                    "eventCardId": "world-2008-global-financial-crisis",
                    "country": "DE",
                    "target": "demand",
                    "year": 2030,
                }
            ],
        },
    ],
}


def write(name: str, body: object) -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    path = OUT_DIR / name
    path.write_text(json.dumps(body, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(f"書き出し: {path.relative_to(ROOT)}")


def main() -> None:
    for scenario in SCENARIOS:
        write(f"{scenario['id']}.json", scenario)
    write("branch_points.json", BRANCH_POINTS)


if __name__ == "__main__":
    main()

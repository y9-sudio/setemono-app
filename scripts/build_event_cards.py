"""事実カード（出来事）を data/world/events/ と data/countries/<国>/events/ に書き出す（P2：マクロモデル用）。

カードの解説は自分の言葉で書く（CLAUDE.md 5.1）。出典のページは実際に取得して data/raw/ に保存し、
カードの根拠になる言葉がページにあることを確かめてから書き出す（ルール1）。確かめられなければ止まる。
取得日（accessedOn）は、ページを実際に取得した日。

使い方（リポジトリのルートで）:
    .venv/bin/python scripts/build_event_cards.py
    .venv/bin/python scripts/build_event_cards.py --refresh  # 保存済みのページを使わずに取り直す

マクロモデルは、ここにあるカードの ID に「出来事による一時的なずれ」をひも付ける
（packages/engine/src/macro/shocks.ts）。ずれの大きさはモデルの設定値で、カードには入れない（ルール2）。
"""

from __future__ import annotations

import argparse
import hashlib
import json
import pathlib
import sys
from dataclasses import dataclass

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from toki_data import common  # noqa: E402


@dataclass(frozen=True)
class Evidence:
    source_id: str
    url: str
    locator: str
    # ページの本文にこの言葉がすべてあることを確かめる
    must_contain: tuple[str, ...]


@dataclass(frozen=True)
class Card:
    id: str
    date: str
    layer: str
    place: str
    title: str
    summary: str
    evidence: tuple[Evidence, ...]


CAO_REPORT = "jp-cao-annual-economic-report"
FRB_MPR = "us-frb-monetary-policy-report"

CARDS: tuple[Card, ...] = (
    Card(
        id="jp-1973-oil-crisis",
        date="1973",
        layer="country",
        place="JP",
        title="第一次石油危機と物価の急騰",
        summary=(
            "1973年春から消費者物価が急に上がり始め、秋に石油危機が起きると、海外からの物価の押し上げが"
            "さらに強まった。翌1974年にかけて、物価の急騰が日本の経済の大きな問題になった。"
        ),
        evidence=(
            Evidence(
                CAO_REPORT,
                "https://www5.cao.go.jp/keizai3/keizaiwp/wp-je74/wp-je74-01201.html",
                "昭和49年 年次経済報告（経済企画庁）第1部第2章「2. 物価急騰の要因と影響」",
                ("石油危機", "消費者物価"),
            ),
        ),
    ),
    Card(
        id="world-2008-global-financial-crisis",
        date="2008",
        layer="world",
        place="WORLD",
        title="世界金融危機",
        summary=(
            "2008年の後半に金融市場の混乱が深まり、アメリカの経済は大きく弱まった。日本では2008年秋から"
            "輸出が急に落ち込み、これまでにない速さで景気が悪くなった。"
        ),
        evidence=(
            Evidence(
                FRB_MPR,
                "https://www.federalreserve.gov/monetarypolicy/mpr_20090224_part1.htm",
                "Monetary Policy Report, February 24, 2009, Part 1: Overview",
                ("weakened markedly", "financial markets"),
            ),
            Evidence(
                CAO_REPORT,
                "https://www5.cao.go.jp/j-j/wp/wp-je09/09b01000.html",
                "平成21年度 年次経済財政報告 第1章「急速な景気後退に陥った日本経済」",
                ("輸出", "景気の悪化"),
            ),
        ),
    ),
    Card(
        id="world-2020-covid-19-pandemic",
        date="2020",
        layer="world",
        place="WORLD",
        title="新型コロナウイルス感染症の世界的な流行",
        summary=(
            "2020年、新型コロナウイルス感染症が世界に広がり、アメリカでも日本でも経済に大きな打撃を与えた。"
            "日本では2月から、まず訪日客による需要がなくなった。"
        ),
        evidence=(
            Evidence(
                FRB_MPR,
                "https://www.federalreserve.gov/monetarypolicy/2020-06-mpr-summary.htm",
                "Monetary Policy Report, June 2020, Summary",
                ("COVID-19", "economic hardship"),
            ),
            Evidence(
                CAO_REPORT,
                "https://www5.cao.go.jp/j-j/wp/wp-je20/h01-01.html",
                "令和2年度 年次経済財政報告 第1章第1節「感染症流行下の我が国経済の動向」",
                ("感染症", "インバウンド需要"),
            ),
        ),
    ),
)


def _decode(body: bytes) -> str:
    for encoding in ("utf-8", "cp932", "euc_jp"):
        try:
            return body.decode(encoding)
        except UnicodeDecodeError:
            continue
    raise ValueError("ページの文字コードを判定できません")


def _card_path(card: Card) -> pathlib.Path:
    if card.layer == "world":
        return common.ROOT / "data" / "world" / "events" / f"{card.id}.json"
    return common.ROOT / "data" / "countries" / card.place.lower() / "events" / f"{card.id}.json"


def build_card(card: Card, known_sources: set[str]) -> dict[str, object]:
    refs: list[dict[str, str]] = []
    for evidence in card.evidence:
        if evidence.source_id not in known_sources:
            raise SystemExit(f"{card.id}: 出典台帳にない出典IDです: {evidence.source_id}")
        # ページごとに別のファイル名で保存する
        filename = hashlib.sha1(evidence.url.encode()).hexdigest()[:12] + ".html"
        got = common.download(evidence.url, evidence.source_id, filename)
        text = _decode(got.body)
        for phrase in evidence.must_contain:
            if phrase not in text:
                raise SystemExit(f"{card.id}: {evidence.url} に「{phrase}」が見つかりません")
        refs.append(
            {
                "sourceId": evidence.source_id,
                "accessedOn": got.retrieved_on,
                "locator": f"{evidence.locator}（{evidence.url}）",
            }
        )
    return {
        "id": card.id,
        "date": card.date,
        "layer": card.layer,
        "place": card.place,
        "kind": "fact",
        "title": card.title,
        "summary": card.summary,
        "effects": [],
        "sources": refs,
        "status": "ok",
    }


def main() -> int:
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[attr-defined]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="保存済みのページを使わずに取り直す")
    args = parser.parse_args()
    common.set_refresh(args.refresh)
    registry = json.loads(common.SOURCES_JSON.read_text(encoding="utf-8"))
    known = {record["id"] for record in registry["sources"]}
    for card in CARDS:
        path = _card_path(card)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(
            json.dumps(build_card(card, known), ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
            newline="\n",
        )
        print(f"書き出し: {path.relative_to(common.ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

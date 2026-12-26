"""事実カード（出来事）を data/world/events/、data/countries/<国>/events/、data/regions/<地域>/events/ に
書き出す（P2：マクロモデル用、P3：阪神間・宝塚市）。

カードの解説は自分の言葉で書く（CLAUDE.md 5.1）。出典のページ（HTML・Excel・PDF）は実際に取得して
data/raw/ に保存し、カードの根拠になる言葉が本文にあることを確かめてから書き出す（ルール1）。
確かめられなければ止まる。本文と根拠の言葉は、空白（全角の空白を含む）を取り除いてから比べる
（表のセルや PDF では、字の間に空白が入っていることがあるため）。
取得日（accessedOn）は、ページを実際に取得した日。

使い方（リポジトリのルートで）:
    .venv/bin/python scripts/build_event_cards.py
    .venv/bin/python scripts/build_event_cards.py --refresh  # 保存済みのページを使わずに取り直す

マクロモデルは、ここにあるカードの ID に「出来事による一時的なずれ」をひも付ける
（packages/engine/src/macro/shocks.ts）。ずれの大きさはモデルの設定値で、カードには入れない（ルール2）。
"""

from __future__ import annotations

import argparse
import json
import pathlib
import sys
from dataclasses import dataclass

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from toki_data import common, documents  # noqa: E402
from toki_data.documents import Evidence  # noqa: E402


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
TAKARAZUKA_BOOK = "jp-takarazuka-statistical-book"
TAKARAZUKA_PRESS = "jp-takarazuka-press-release"
NDMA_WEBSITE = "jp-ndma-website"
TAKARAZUKA_BOOK_URL = (
    "https://www.city.takarazuka.hyogo.jp/_res/projects/default_project/_page_/001/063/009/"
    "r6/tshr07.xlsx"
)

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
    # P7：改変世界モードの分岐点にひも付ける出来事
    Card(
        id="jp-1985-plaza-accord",
        date="1985-09-22",
        layer="country",
        place="JP",
        title="プラザ合意と急速な円高",
        summary=(
            "1985年9月22日、日米英独仏の5か国の蔵相・中央銀行総裁会議（G5）が、協調してドル高を直すことで"
            "合意した。協調介入をきっかけに円は急に高くなり、1ドル242円ほどだった円相場は、9月末に210円台、"
            "翌1986年の春には180円前後になった。"
        ),
        evidence=(
            Evidence(
                CAO_REPORT,
                "https://www5.cao.go.jp/keizai3/keizaiwp/wp-je86/wp-je86-00102.html",
                "昭和61年 年次経済報告（経済企画庁）第1章第2節「2. ドル高修正の進展」",
                ("5か国蔵相・中央銀行総裁会議(G5)の合意", "242円程度", "210円台"),
            ),
        ),
    ),
    Card(
        id="jp-1989-discount-rate-hikes",
        date="1989-05",
        layer="country",
        place="JP",
        title="バブル期の公定歩合の引き上げ",
        summary=(
            "1989年5月、日本銀行は物価の上昇を防ぐため、およそ9年ぶりに公定歩合を引き上げた。"
            "その後も10月・12月、1990年3月と引き上げが続き、1年足らずで4回の引き上げになった。"
        ),
        evidence=(
            Evidence(
                CAO_REPORT,
                "https://www5.cao.go.jp/keizai3/keizaiwp/wp-je90/wp-je90-00104.html",
                "平成2年 年次経済報告（経済企画庁）第1章第4節「4. 金融自由化と最近の金融政策」",
                ("9年振りに公定歩合が引き上げ", "4次に亘り引き上げ"),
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
    # --- P3：阪神間（兵庫県・宝塚市） ---
    Card(
        id="jp-28214-1954-takarazuka-city-founded",
        date="1954-04-01",
        layer="local",
        place="JP-28214",
        title="宝塚市が生まれる",
        summary=(
            "1954年4月1日、宝塚町と良元村が合併して宝塚市ができた。翌1955年3月に長尾村と西谷村を"
            "編入し（旧長尾村の一部は伊丹市に編入）、市の区域はほぼ今の形になった。"
        ),
        evidence=(
            Evidence(
                TAKARAZUKA_BOOK,
                TAKARAZUKA_BOOK_URL,
                "宝塚市統計書（令和7年版）表1-1「市域の変遷」",
                (
                    "昭和29年4月1日",
                    "合体合併",
                    "宝塚町",
                    "良元村",
                    "昭和30年3月10日",
                    "長尾村",
                    "昭和30年3月14日",
                    "西谷村",
                    "旧長尾村の一部を伊丹に編入",
                ),
                sheet="1-1",
            ),
        ),
    ),
    Card(
        id="jp-28214-1970-nakayamadai-new-town",
        date="1970",
        layer="local",
        place="JP-28214",
        title="中山台ニュータウンの開発・分譲",
        summary=(
            "1970年、宝塚市で総面積約220ヘクタールの大型の分譲住宅地「中山台ニュータウン」が開発・分譲"
            "された。いまは約1万2千人が暮らすが、開発から50年以上がたち、少子高齢化による人口の減少や、"
            "住宅・施設の老朽化が課題になっている。"
        ),
        evidence=(
            Evidence(
                TAKARAZUKA_PRESS,
                "https://www.city.takarazuka.hyogo.jp/_res/projects/default_project/_page_/001/059/080/"
                "r707_1-1.pdf",
                "宝塚市 記者発表資料（令和7年7月23日）「公民連携による『中山台ニュータウン』再生事業を推進します」",
                ("昭和45(1970)年に開発・分譲", "総面積約220ha", "約12,000人", "少子高齢化", "老朽化"),
            ),
        ),
    ),
    Card(
        id="jp-28214-1987-population-200000",
        date="1987-11-09",
        layer="local",
        place="JP-28214",
        title="宝塚市の人口が20万人を超える",
        summary=(
            "宝塚市の人口は1960年代から1970年代にかけて急に増え、1967年1月に10万人、1973年8月に15万人を"
            "超えた。1987年11月9日には20万人を超えた。"
        ),
        evidence=(
            Evidence(
                TAKARAZUKA_BOOK,
                TAKARAZUKA_BOOK_URL,
                "宝塚市統計書（令和7年版）表2-1「人口の推移」の注",
                ("昭和42年1月27日10万人", "昭和48年8月17日15万人", "昭和62年11月9日20万人突破"),
                sheet="2-1-1",
            ),
        ),
    ),
    Card(
        id="jp-28-1995-hanshin-awaji-earthquake",
        date="1995-01-17",
        layer="region",
        place="JP-28",
        title="阪神・淡路大震災",
        summary=(
            "1995年1月17日5時46分、淡路島北部を震源とするマグニチュード7.3の地震が起きた。神戸市・芦屋市・"
            "西宮市・宝塚市などで震度7を記録し、死者は6,434人にのぼった。住宅は約10万5千棟が全壊した。"
        ),
        evidence=(
            Evidence(
                NDMA_WEBSITE,
                "https://www.bousai.go.jp/kaigirep/houkokusho/hukkousesaku/saigaitaiou/output_html_1/"
                "case199501.html",
                "災害対応資料集「平成7年阪神・淡路大震災」1. 災害の概要",
                ("平成７年１月17日（火）５時46分", "マグニチュード7.3", "震度７：神戸市、芦屋市、西宮市、宝塚市"),
            ),
            Evidence(
                NDMA_WEBSITE,
                "https://www.bousai.go.jp/kyoiku/kyokun/hanshin_awaji/earthquake/index.html",
                "阪神・淡路大震災教訓情報資料集「阪神・淡路大震災の概要」",
                ("死者6,434名", "全壊が約10万5,000棟"),
            ),
        ),
    ),
    Card(
        id="jp-28214-1995-earthquake-damage",
        date="1995-01-17",
        layer="local",
        place="JP-28214",
        title="阪神・淡路大震災の宝塚市の被害",
        summary=(
            "阪神・淡路大震災で、宝塚市では117人が亡くなり、住宅は全壊3,559棟・半壊9,313棟の被害を受けた。"
            "市内を通る中国自動車道も宝塚の付近で橋が傷み、地震のあと10日間通行止めになった。"
        ),
        evidence=(
            Evidence(
                NDMA_WEBSITE,
                "https://www.bousai.go.jp/kaigirep/houkokusho/hukkousesaku/saigaitaiou/output_html_1/"
                "case199501.html",
                "災害対応資料集「平成7年阪神・淡路大震災」1. 災害の概要（市町別の被害の表）、"
                "交通ネットワークに関する課題",
                (
                    "宝塚市117（1.83）3,5599,31312,872",
                    "中国自動車道も宝塚付近で橋梁が損傷し、地震後10日間は通行止め",
                ),
            ),
        ),
    ),
)


def _card_path(card: Card) -> pathlib.Path:
    name = f"{card.id}.json"
    if card.layer == "world":
        return common.ROOT / "data" / "world" / "events" / name
    if card.layer == "country":
        return common.ROOT / "data" / "countries" / card.place.lower() / "events" / name
    # 地域・市町村のカードは、その場所の地域のフォルダ（common.REGION_DIRS）に置く
    return common.series_dir(card.place.lower()) / "events" / name


def build_card(card: Card, known_sources: set[str]) -> dict[str, object]:
    refs = [documents.verify(evidence, known_sources, card.id) for evidence in card.evidence]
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

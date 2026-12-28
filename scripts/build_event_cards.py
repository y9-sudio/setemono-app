"""事実カード（出来事）を data/world/events/、data/countries/<国>/events/、data/regions/<地域>/events/ に
書き出す（P2：マクロモデル用、P3：阪神間・宝塚市、P12：隣の5つの市）。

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
    # ---- 宝塚市の隣の5つの市（P12） ----
    Card(
        id="jp-28202-1916-amagasaki-city-founded",
        date="1916-04-01",
        layer="local",
        place="JP-28202",
        title="尼崎市が生まれる",
        summary=(
            "1916年4月1日、尼崎町と立花村の一部が合併して尼崎市ができた。その後、1936年に小田村、1"
            "942年に大庄・武庫・立花の3村、1947年に園田村と一緒になり、ほぼ今の市の区域になった。"
        ),
        evidence=(
            Evidence(
                "jp-amagasaki-website",
                "https://www.city.amagasaki.hyogo.jp/_res/projects/default_project/_page_/001/041/144/kihonhoushin.pdf",
                "尼崎市市制110周年記念 基本方針（尼崎市の沿革、市制110周年記念日）",
                ("市制施行日は大正5年(1916年)4月1日", "尼崎市と小田村が合併", "大庄村、武庫村、立花村が合併", "尼崎市と園田村が合併",),
            ),
        ),
    ),
    Card(
        id="jp-28202-2000-air-pollution-settlement",
        date="2000-12-08",
        layer="local",
        place="JP-28202",
        title="尼崎の大気汚染の裁判が和解する",
        summary=(
            "工場の煙や自動車の排気ガスで健康を害した尼崎市の公害病の患者と遺族が、1988年12月に国・阪神"
            "高速道路公団と企業9社を訴えた。企業とは1999年2月に和解し、2000年1月の判決では、排気ガ"
            "スの差し止めが全国で初めて認められた。同じ年の12月8日、国・公団とも和解した。"
        ),
        evidence=(
            Evidence(
                "jp-erca-air-pollution-lawsuits",
                "https://www.erca.go.jp/yobou/saiban/amagasaki/",
                "記録で見る大気汚染と裁判「尼崎」",
                ("1988年12月26日", "企業9社", "1999年2月17日", "差止が認められた全国で初めて", "2000年12月8日",),
            ),
        ),
    ),
    Card(
        id="jp-28204-1925-nishinomiya-city-founded",
        date="1925-04-01",
        layer="local",
        place="JP-28204",
        title="西宮市が生まれる",
        summary=(
            "1925年4月1日、西宮町が市になり、西宮市ができた。まわりの町や村との合併は1951年まで続き"
            "、このとき、ほぼ今の市の区域になった。"
        ),
        evidence=(
            Evidence(
                "jp-nishinomiya-website",
                "https://www.nishi.or.jp/shisei/koho/sakuraFM/tetteikaibo/2015/4gatsugo.html",
                "西宮徹底解剖 4月号「市制90年 90年前の西宮あれこれ」",
                ("大正14年4月1日", "西宮市が誕生",),
            ),
            Evidence(
                "jp-nishinomiya-statistical-book",
                "https://www.nishi.or.jp/shisei/tokei/tokeikankobutsu/tokeisho.files/R07-02-jinkou.xlsx",
                "西宮市統計書（令和7年版）表2-1（合併のあった年と面積）",
                ("26※", "※は、合併のあった年次である",),
            ),
        ),
    ),
    Card(
        id="jp-28204-1963-education-residential-city",
        date="1963-11-03",
        layer="local",
        place="JP-28204",
        title="西宮市の文教住宅都市宣言",
        summary=(
            "1963年11月3日、西宮市は「文教住宅都市」を宣言した。工業や人口が都市に集まり、公害などの問"
            "題が起きるなかで、教育と住まいの環境を大切にするまちづくりを市の方針に決めた。"
        ),
        evidence=(
            Evidence(
                "jp-nishinomiya-website",
                "https://www.nishi.or.jp/shisei/shinogaiyo/toshisengen/jutakutoshisengen.html",
                "文教住宅都市宣言",
                ("昭和38年11月3日", "「文教住宅都市」と定め", "公害",),
            ),
        ),
    ),
    Card(
        id="jp-28206-1940-ashiya-city-founded",
        date="1940-11-10",
        layer="local",
        place="JP-28206",
        title="芦屋市が生まれる",
        summary=(
            "1940年11月10日、精道村が市になり、芦屋市ができた。全国で173番目の市で、村の中でよく知"
            "られていた地名「芦屋」を市の名前にした。"
        ),
        evidence=(
            Evidence(
                "jp-ashiya-website",
                "https://www.city.ashiya.lg.jp/kokusai/living_information/a_brief_history_of_ashiya.html",
                "A Brief History of Ashiya／芦屋市の歴史",
                ("昭和15年(1940年)11月10日", "173番目の市", "精道村",),
            ),
        ),
    ),
    Card(
        id="jp-28206-1951-international-residential-city",
        date="1951-03",
        layer="local",
        place="JP-28206",
        title="芦屋国際文化住宅都市建設法",
        summary=(
            "戦災や台風からの復興が進むなか、住民投票の結果をうけて、1951年3月に「芦屋国際文化住宅都市建"
            "設法」が公布された。この法律をもとに、国際性と文化性のある住宅都市をめざすまちづくりが進められた"
            "。"
        ),
        evidence=(
            Evidence(
                "jp-ashiya-website",
                "https://www.city.ashiya.lg.jp/kouhou/ayumi.html",
                "芦屋市の歴史と略年表",
                ("住民投票の結果、昭和26年3月「芦屋国際文化住宅都市建設法」が公布", "台風",),
            ),
        ),
    ),
    Card(
        id="jp-28207-1940-itami-city-founded",
        date="1940-11-10",
        layer="local",
        place="JP-28207",
        title="伊丹市が生まれる",
        summary=(
            "1940年11月10日、伊丹町と稲野村が合併して伊丹市ができた。1947年に神津村、1955年に"
            "長尾村の一部を編入し、今の市の区域になった。"
        ),
        evidence=(
            Evidence(
                "jp-itami-website",
                "https://www.city.itami.lg.jp/mirai/sinosyoukai/21181.html",
                "歴史（年表）",
                ("伊丹市制施行(10日)", "昭和22年3月神津村編入", "昭和30年4月長尾村の一部編入",),
            ),
            Evidence(
                "jp-itami-website",
                "https://www.city.itami.lg.jp/material/files/group/7/01tochioyobikisyou06.pdf",
                "伊丹市統計書 土地及び気象（市域の変遷）",
                ("昭和15年(1940年)11月10日伊丹町、稲野村合併、市制施行",),
            ),
        ),
    ),
    Card(
        id="jp-28207-1964-airport-jets",
        date="1964-06",
        layer="local",
        place="JP-28207",
        title="大阪国際空港にジェット旅客機が就航する",
        summary=(
            "大阪空港は1958年3月に開港し、翌年「大阪国際空港」になった。1964年6月にジェット旅客機が"
            "飛び始め、同じ年の10月には騒音対策の協議会ができた。伊丹市は1973年10月に空港の撤去を求め"
            "る都市宣言をした。1990年12月に空港を残すことが決まった。"
        ),
        evidence=(
            Evidence(
                "jp-itami-website",
                "https://www.city.itami.lg.jp/mirai/sinosyoukai/21181.html",
                "歴史（年表）",
                ("昭和33年3月「大阪空港」開港", "昭和39年6月大阪国際空港にジェット旅客機就航。10月大阪国際空港騒音対", "10月大阪国際空港撤去都市を宣言", "12月大阪国際空港の存続決定",),
            ),
        ),
    ),
    Card(
        id="jp-28217-1954-kawanishi-city-founded",
        date="1954-08-01",
        layer="local",
        place="JP-28217",
        title="川西市が生まれる",
        summary=(
            "1954年8月1日、川西町・多田村・東谷村の1町2村が合併して川西市ができた。このときの人口は3"
            "万3,741人だった。"
        ),
        evidence=(
            Evidence(
                "jp-kawanishi-website",
                "https://www2.city.kawanishi.hyogo.jp/kinenshi70th/timeline/1954.html",
                "川西市制70周年記念誌 川西市のあゆみ 1954年",
                ("8月1日に川西町、多田村、東谷村の1町2村が合併し、川西市が誕生", "3万3,741人",),
            ),
        ),
    ),
    Card(
        id="jp-28217-1970-population-boom",
        date="1970",
        layer="local",
        place="JP-28217",
        title="川西市が県内一の人口急増都市になる",
        summary=(
            "1970年、清和台団地の分譲が始まった。この年、川西市は兵庫県で一番人口の増え方が急な市になり、"
            "公共施設の整備を急いだ。"
        ),
        evidence=(
            Evidence(
                "jp-kawanishi-website",
                "https://www2.city.kawanishi.hyogo.jp/kinenshi70th/timeline/1970.html",
                "川西市制70周年記念誌 川西市のあゆみ 1970年",
                ("清和台団地の分譲が開始", "県下一の人口急増都市", "公共施設の拡充整備",),
            ),
        ),
    ),
    Card(
        id="jp-28202-1995-earthquake-damage",
        date="1995-01-17",
        layer="local",
        place="JP-28202",
        title="阪神・淡路大震災の尼崎市の被害",
        summary=(
            "阪神・淡路大震災で、尼崎市では49人が亡くなり、住宅は全壊5,688棟・半壊36,002棟の被害"
            "を受けた。"
        ),
        evidence=(
            Evidence(
                "jp-ndma-website",
                "https://www.bousai.go.jp/kaigirep/houkokusho/hukkousesaku/saigaitaiou/output_html_1/"
                "case199501.html",
                "災害対応資料集「平成7年阪神・淡路大震災」1. 災害の概要（市町別の被害の表）",
                ("尼崎市49（0.77）5,68836,00241,690",),
            ),
        ),
    ),
    Card(
        id="jp-28204-1995-earthquake-damage",
        date="1995-01-17",
        layer="local",
        place="JP-28204",
        title="阪神・淡路大震災の西宮市の被害",
        summary=(
            "阪神・淡路大震災で、西宮市では1,126人が亡くなり、住宅は全壊20,667棟・半壊14,597"
            "棟の被害を受けた。"
        ),
        evidence=(
            Evidence(
                "jp-ndma-website",
                "https://www.bousai.go.jp/kaigirep/houkokusho/hukkousesaku/saigaitaiou/output_html_1/"
                "case199501.html",
                "災害対応資料集「平成7年阪神・淡路大震災」1. 災害の概要（市町別の被害の表）",
                ("西宮市1,126（17.59）20,66714,59735,264",),
            ),
        ),
    ),
    Card(
        id="jp-28206-1995-earthquake-damage",
        date="1995-01-17",
        layer="local",
        place="JP-28206",
        title="阪神・淡路大震災の芦屋市の被害",
        summary=(
            "阪神・淡路大震災で、芦屋市では443人が亡くなり、住宅は全壊3,915棟・半壊3,571棟の被害"
            "を受けた。"
        ),
        evidence=(
            Evidence(
                "jp-ndma-website",
                "https://www.bousai.go.jp/kaigirep/houkokusho/hukkousesaku/saigaitaiou/output_html_1/"
                "case199501.html",
                "災害対応資料集「平成7年阪神・淡路大震災」1. 災害の概要（市町別の被害の表）",
                ("芦屋市443（6.92）3,9153,5717,486",),
            ),
        ),
    ),
    Card(
        id="jp-28207-1995-earthquake-damage",
        date="1995-01-17",
        layer="local",
        place="JP-28207",
        title="阪神・淡路大震災の伊丹市の被害",
        summary=(
            "阪神・淡路大震災で、伊丹市では22人が亡くなり、住宅は全壊1,395棟・半壊7,499棟の被害を"
            "受けた。"
        ),
        evidence=(
            Evidence(
                "jp-ndma-website",
                "https://www.bousai.go.jp/kaigirep/houkokusho/hukkousesaku/saigaitaiou/output_html_1/"
                "case199501.html",
                "災害対応資料集「平成7年阪神・淡路大震災」1. 災害の概要（市町別の被害の表）",
                ("伊丹市22（0.34）1,3957,4998,894",),
            ),
        ),
    ),
    Card(
        id="jp-28217-1995-earthquake-damage",
        date="1995-01-17",
        layer="local",
        place="JP-28217",
        title="阪神・淡路大震災の川西市の被害",
        summary=(
            "阪神・淡路大震災で、川西市では4人が亡くなり、住宅は全壊554棟・半壊2,728棟の被害を受けた"
            "。"
        ),
        evidence=(
            Evidence(
                "jp-ndma-website",
                "https://www.bousai.go.jp/kaigirep/houkokusho/hukkousesaku/saigaitaiou/output_html_1/"
                "case199501.html",
                "災害対応資料集「平成7年阪神・淡路大震災」1. 災害の概要（市町別の被害の表）",
                ("川西市4（0.06）5542,7283,282",),
            ),
        ),
    ),
    # ---- 1960年より前（P11：1920〜1959年生まれの主人公のための前史）と国民皆年金 ----
    Card(
        id="jp-1923-great-kanto-earthquake",
        date="1923-09-01",
        layer="country",
        place="JP",
        title="関東大震災",
        summary=(
            "大正12年9月1日、マグニチュード7.9の地震が南関東を襲い、火災が広がって東京や横浜を中心に約10万5,000人が亡くなったり行方が分からなくなったりした。"
        ),
        evidence=(
            Evidence(
                NDMA_WEBSITE,
                "https://www.bousai.go.jp/kaigirep/hakusho/r05/honbun/t1_1s_01_00.html",
                "令和5年版 防災白書 特集1 第1章第1節",
                ("10万5,000人", "マグニチュード7.9", "大正12年(1923年)9月1日",),
            ),
        ),
    ),
    Card(
        id="jp-1930-showa-depression",
        date="1930",
        layer="country",
        place="JP",
        title="昭和恐慌",
        summary=(
            "金本位制への復帰（金解禁）と世界恐慌の影響が重なり、1930年と1931年に、消費者物価がそれぞれ前の年より10％以上下がった。"
        ),
        evidence=(
            Evidence(
                CAO_REPORT,
                "https://www5.cao.go.jp/j-j/wp/wp-je01/wp-je01-00102.html",
                "平成13年度 年次経済財政報告 第1章第2節（過去のデフレの説明）",
                ("金解禁と世界恐慌の影響を受けて、それぞれ前年比10%以上の下落",),
            ),
        ),
    ),
    Card(
        id="jp-1937-sino-japanese-war",
        date="1937-07-07",
        layer="country",
        place="JP",
        title="盧溝橋事件（日中戦争の始まり）",
        summary=(
            "1937年7月7日に盧溝橋事件が起き、日中戦争の始まりになった。"
            "ここから、暮らしや教育が少しずつ戦時の体制に変わっていく。"
        ),
        evidence=(
            Evidence(
                "jp-jacar-weekly-report",
                "https://jacar.go.jp/shuhou/nenpyo.html",
                "年表 1937年",
                ("盧溝橋事件(日中戦争の発端)",),
            ),
        ),
    ),
    Card(
        id="jp-1938-national-mobilization-law",
        date="1938-04-01",
        layer="country",
        place="JP",
        title="国家総動員法の公布",
        summary=(
            "戦争のために必要なとき、政府が人や物を広く統制できるようにする法律が公布された。"
        ),
        evidence=(
            Evidence(
                "jp-national-archives-ayumi",
                "https://www.archives.go.jp/ayumi/kobetsu/s13_1938_03.html",
                "国家総動員法が制定される",
                ("昭和13年(1938)4月1日", "政府が広範な統制を行えるよう定めました",),
            ),
        ),
    ),
    Card(
        id="jp-1941-pacific-war",
        date="1941-12-08",
        layer="country",
        place="JP",
        title="太平洋戦争の開戦",
        summary=(
            "1941年12月8日、太平洋戦争が始まった。"
            "1937年からの日中戦争に続く戦争は、1945年8月まで続く。"
        ),
        evidence=(
            Evidence(
                "jp-ndl-constitution-chronology",
                "https://www.ndl.go.jp/constitution/etc/history01.html",
                "年表 1941年12月8日",
                ("12月8日太平洋戦争開始",),
            ),
        ),
    ),
    Card(
        id="jp-1943-student-mobilization",
        date="1943-10",
        layer="country",
        place="JP",
        title="学生の徴兵猶予の停止（学徒出陣）",
        summary=(
            "学生に認められていた、徴兵を先に延ばす仕組み（徴兵猶予）が、理工科系と教員養成の学生を除いて止められ、多くの学生が戦争に行くことになった。"
            "文科系の大学や専門学校は整理・統合された。"
        ),
        evidence=(
            Evidence(
                "jp-mext-school-system-history",
                "https://www.mext.go.jp/b_menu/hakusho/html/others/detail/1317703.htm",
                "学制百年史 戦時下の学生・生徒",
                ("昭和十八年十月", "一般学生の徴兵猶予を停止し", "学徒の全面的な出陣"),
            ),
        ),
    ),
    Card(
        id="jp-1944-school-evacuation",
        date="1944",
        layer="country",
        place="JP",
        title="学童疎開と学徒動員",
        summary=(
            "戦局が悪くなり、国民学校の子どもを地方へ移すことになった（学童疎開）。"
            "親せきなどを頼れない子どもは、集団で移った。"
            "生徒や学生は工場などで働き（学徒動員）、終戦のときには340万人をこえていたといわれる。"
        ),
        evidence=(
            Evidence(
                "jp-mext-school-system-history",
                "https://www.mext.go.jp/b_menu/hakusho/html/others/detail/1317693.htm",
                "学制百年史 学徒動員・学童疎開",
                ("学童疎開昭和十九年", "縁故先への疎開をまず勧奨し", "動員学徒の数は三四○万人をこえた"),
            ),
        ),
    ),
    Card(
        id="jp-28-1945-hanshin-air-raids",
        date="1945-08-05",
        layer="region",
        place="JP-28",
        title="阪神間の空襲",
        summary=(
            "1945年5月から8月にかけて、西宮など阪神間の町がくり返し空襲を受けた。"
            "7月24日の空襲は、川西航空機の宝塚工場をねらったものだった。"
            "8月5日の夜からの空襲で、西宮の南部の市街地はほとんど焼けた。"
        ),
        evidence=(
            Evidence(
                "jp-mic-war-damage",
                "https://www.soumu.go.jp/main_sosiki/daijinkanbou/sensai/situation/state/kinki_11.html",
                "1. 空襲の状況（第1回〜第5回）",
                ("昭和20(1945)年5月11日", "爆撃目標が川西航空機宝塚工場にあった", "市の南部市街地はほとんど全滅"),
            ),
        ),
    ),
    Card(
        id="jp-1945-end-of-war",
        date="1945-08-15",
        layer="country",
        place="JP",
        title="終戦",
        summary=(
            "1945年8月15日、戦争の終わりを伝える天皇の言葉（終戦の詔書）がラジオで放送された。"
            "このあと日本は連合国の占領のもとで、制度を大きく変えていく。"
        ),
        evidence=(
            Evidence(
                "jp-ndl-constitution-chronology",
                "https://www.ndl.go.jp/constitution/etc/history01.html",
                "年表 1945年8月15日",
                ("8月15日正午、終戦の詔書を放送",),
            ),
        ),
    ),
    Card(
        id="jp-1946-new-yen",
        date="1946-02-17",
        layer="country",
        place="JP",
        title="預金の封鎖と新円への切り替え",
        summary=(
            "終戦後の激しい物価の上昇をおさえるため、銀行の預金が引き出せなくなり、手持ちのお札は預けて新しいお札（新円）に替えることになった。"
            "引き出せる額も決められた。"
        ),
        evidence=(
            Evidence(
                "jp-national-archives-ayumi",
                "https://www.archives.go.jp/ayumi/kobetsu/s21_1946_02.html",
                "金融緊急措置令が公布される",
                ("金融機関の預貯金を封鎖し", "新円の引き出しも制限し",),
            ),
        ),
    ),
    Card(
        id="jp-1947-new-junior-high-school",
        date="1947-04",
        layer="country",
        place="JP",
        title="新制中学校の始まり（義務教育9年）",
        summary=(
            "学校の仕組みが6・3・3・4制に変わり、1947年4月から小学校6年と中学校3年の9年間が義務教育になった。"
            "翌年からは新制の高等学校も始まった。"
        ),
        evidence=(
            Evidence(
                "jp-mext-school-system-history",
                "https://www.mext.go.jp/b_menu/hakusho/html/others/detail/1317744.htm",
                "学制百年史 新制中学校",
                ("新制中学校は昭和二十二年四月から発足した", "九か年の義務教育制度が確立"),
            ),
            Evidence(
                "jp-mext-school-system-history",
                "https://www.mext.go.jp/b_menu/hakusho/html/others/detail/1317739.htm",
                "学制百年史 義務教育",
                ("三年制の中学校を含めて義務教育を九年に延長し",),
            ),
        ),
    ),
    Card(
        id="jp-1947-local-autonomy-law",
        date="1947-04-17",
        layer="country",
        place="JP",
        title="地方自治法が公布される",
        summary=(
            "1947年4月17日に地方自治法が公布され、5月3日に日本国憲法と同時に施行された。前の年の制度の改正で、"
            "都道府県の知事や市町村長も選挙で選ぶことになり、今の地方自治の形ができた。"
        ),
        evidence=(
            Evidence(
                "jp-national-archives-ayumi",
                "https://www.archives.go.jp/ayumi/kobetsu/s22_1947_04.html",
                "昭和22年（1947）4月 地方自治法が制定される",
                ("昭和22年(1947)4月17日地方自治法が公布され、日本国憲法と同時に施行されました",),
            ),
            Evidence(
                "jp-mic-local-autonomy-history",
                "https://www.soumu.go.jp/main_sosiki/jichi_gyousei/bunken/history.html",
                "地方自治制度の歴史（昭和21年の東京都制・府県制・市制・町村制改正）",
                ("都道長官・府県知事・市町村長の公選",),
            ),
        ),
    ),
    Card(
        id="jp-1950-korean-war-boom",
        date="1950",
        layer="country",
        place="JP",
        title="朝鮮戦争の特需",
        summary=(
            "1950年に始まった朝鮮戦争で、戦争に関わる注文（特需）と輸出が増え、日本の生産と物価が上がった。"
            "景気が上向くきっかけになった。"
        ),
        evidence=(
            Evidence(
                CAO_REPORT,
                "https://www5.cao.go.jp/keizai3/keizaiwp/wp-je51/wp-je51-010102.html",
                "昭和26年度 年次経済報告（経済の動き）",
                ("朝鮮動乱を契機として",),
            ),
        ),
    ),
    Card(
        id="jp-1956-postwar-is-over",
        date="1956",
        layer="country",
        place="JP",
        title="「もはや戦後ではない」",
        summary=(
            "1956年の経済白書は、戦後の復興による成長が終わり、これからは近代化で伸びていくという意味で「もはや戦後ではない」と書いた。"
        ),
        evidence=(
            Evidence(
                CAO_REPORT,
                "https://www5.cao.go.jp/keizai3/keizaiwp/wp-je56/wp-je56-010501.html",
                "昭和31年度 年次経済報告 結語",
                ("もはや「戦後」ではない",),
            ),
        ),
    ),
    Card(
        id="jp-1961-universal-pension",
        date="1961-04-01",
        layer="country",
        place="JP",
        title="国民年金の保険料の納付が始まる（国民皆年金）",
        summary=(
            "自営業や農業の人なども入る国民年金の保険料の納付が1961年4月に始まり、すべての国民が公的年金に入る「国民皆年金」が実現した。"
        ),
        evidence=(
            Evidence(
                "jp-mhlw-website",
                "https://www.mhlw.go.jp/stf/nenkin_shikumi_04.html",
                "日本の公的年金の歩み（国民皆年金）",
                ("拠出制の国民年金制度は昭和36(1961)年4月から実施",),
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

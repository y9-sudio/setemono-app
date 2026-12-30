# scripts/ — データの取得・整形スクリプト（開発時のみ）

CLAUDE.md 9章「外部データのファイルを、手でそのまま編集しない」にもとづき、`data/` の外部データはすべてここのスクリプトで作り直せるようにする。ゲームの実行時には使わない。

## 準備

Python 3.13 を使う。`.xls`（旧形式の Excel）を読む安全で保守されている npm パッケージが見当たらないため、データ整備だけ Python にしている。

```bash
python3 -m venv .venv
.venv/bin/pip install -r scripts/requirements.txt
```

## Windows（PC の `D:\claude\12_tokinomachi`）での準備と実行

リポジトリ（GitHub）を正本にして、PC にはその複製を置く。クラウドでの作業も同じリポジトリに入るので、PC では `git pull` すればいつでも最新になる。

必要なもの：Git for Windows と Python 3.13（`winget install --id Git.Git -e`、`winget install --id Python.Python.3.13 -e`。入れたあとは PowerShell を開き直す）。画面やテストも動かすときは Node.js 22 以上と pnpm 10 も入れる。

1回目（フォルダが空でなくても使える。既存のファイルは上書きしない）：

```powershell
New-Item -ItemType Directory -Force -Path D:\claude\12_tokinomachi | Out-Null
Set-Location D:\claude\12_tokinomachi
git init -b main
git remote add origin https://github.com/y9-sudio/setemono-app.git
git fetch origin main
git checkout -t origin/main
py -3.13 -m venv .venv
.\.venv\Scripts\python -m pip install -r scripts\requirements.txt
```

2回目以降は `git pull --ff-only origin main` で最新にする。

BLS（アメリカの失業率・CPI）を PC で取るとき：

```powershell
.\.venv\Scripts\python scripts\build_indicators.py --only us_bls
git add data/countries/us/indicators
git commit -m "data: アメリカの失業率と CPI を BLS から取得（PC で実行）"
git pull --rebase origin main
git push origin main
```

- コミットするのは指標のファイルだけにする（`data/SOURCES.md` と `data/TODO.md` はクラウド側で作り直す。両方で同時に変えると競合するため）。
- 初めてのコミットで名前とメールを聞かれたら `git config --global user.name` と `git config --global user.email` を設定する。初めての push ではブラウザで GitHub へのログインを求められる。
- 出力ファイルの改行は LF に固定している（`.gitattributes`）ので、Windows で作り直しても改行の差分は出ない。
- BLS の API が「1日の上限に達した」と返すときは、翌日にもう一度実行する。

## 使い方（リポジトリのルートで）

```bash
.venv/bin/python scripts/build_indicators.py          # 主要指標を data/countries/*/indicators/ に書き出す
.venv/bin/python scripts/build_indicators.py --refresh # 保存済みの生データを使わずに取り直す
.venv/bin/python scripts/build_indicators.py --only us_bls
.venv/bin/python scripts/build_indicators.py --only worldbank_pink_sheet pwt  # マクロモデルの入力（原油価格・PWT。P2）
python3 scripts/build_sources_md.py                    # data/sources.json から data/SOURCES.md を作る
.venv/bin/python scripts/build_event_cards.py           # 事実カード（マクロモデルの出来事）を書き出す。出典のページに根拠があるか確かめる（P2）。産業の出来事には topics=("industry",) を付け、「街の産業のうつりかわり」に出す（P22）
.venv/bin/python scripts/build_indicators.py --only jp_esri_gdp  # 日本の実質GDP（内閣府の国民経済計算を伸び率でつなぐ。P2）
.venv/bin/python scripts/build_indicators.py --only jp_takarazuka jp_census_municipal jp_ksj_land_price jp_cao_municipal  # 宝塚市の指標（P3。data/regions/jp-hanshin/）。国勢調査・地価・商業は舞台に選べる62の市区町を作る（P12・P13）
.venv/bin/python scripts/build_indicators.py --only jp_hanshin_cities jp_osaka_cities jp_municipal_finance  # 兵庫県・大阪府の市町の人口・世帯数と、総務省の決算（P12・P13。data/regions/jp-hanshin-*/、jp-hokusetsu-*/、jp-osaka-osaka/）
.venv/bin/python scripts/build_indicators.py --only jp_kobe_kyoto  # 神戸市・京都市の人口・世帯数（P15。data/regions/jp-hyogo-kobe/、jp-kyoto-kyoto/）
.venv/bin/python scripts/build_indicators.py --only jp_stat_dashboard  # 62の市区町の2012年からの小売業の販売額（P14）
.venv/bin/python scripts/build_indicators.py --only jp_town_industry  # 全国と62の市区町の失業率・第2次産業の割合・工場で働く人（P21）
.venv/bin/python scripts/build_indicators.py --only jp_household_survey  # 家計調査の消費支出・世帯人員（P4。人生モデルの生活費）
.venv/bin/python scripts/build_indicators.py --only jp_municipal_housing  # 62の市区町の住宅の建て方と、阪神間の6市の震災の住宅の被害（第2段階、P12。街並みビュー）
.venv/bin/python scripts/build_indicators.py --only jp_early_years jp_estat jp_estat_society jp_takarazuka  # 1960年より前の指標（P11。前史）
.venv/bin/python scripts/build_influence_limits.py                       # 主人公が街を動かせる範囲の上限（D8。data/ の指標と data/raw/ の表から計算。生データがなければ取得する）
.venv/bin/python scripts/build_tables.py               # 年齢・学歴別の年収（賃金構造基本統計調査。P4）と、年代別の最終学歴（1990年の国勢調査。P11）の断面の表（data/countries/jp/tables/）
.venv/bin/python scripts/build_institutions.py         # 年度別の制度（税・社会保険。P4。data/countries/jp/rules/ と data/regions/jp-hanshin/rules/）。出典の本文で値を確かめる
.venv/bin/python scripts/build_spillover.py          # 波及ルールの遅れを検証して data/spillover/ に書き出す（P2）
.venv/bin/python scripts/build_lead_lag.py           # 日本と中国・韓国・ドイツの先行・遅れを調べて data/comparisons/ に書き出す（P19。計算には使わない）
.venv/bin/python scripts/build_projections.py        # 公式の将来推計（社人研の全国・地域別、国連 WPP 2024）を data/*/projections/ に書き出す（P7）
.venv/bin/python scripts/build_mortality.py          # 年齢別の死亡率（日本版死亡データベースと社人研の将来生命表）を data/countries/jp/mortality.json に書き出す（P10）
.venv/bin/python scripts/build_scenarios.py          # 未来シナリオ3本と改変世界の分岐点を data/scenarios/ に書き出す（P7。ゲームの仮定）
.venv/bin/python -m unittest discover -s scripts/tests # 遅れの推定のテスト
pnpm test                                              # できたデータがスキーマを通るか確かめる
```

- ダウンロードしたファイルは `data/raw/<出典ID>/` に保存して使い回す（API を高い頻度で呼ばないため）。`data/raw/` はリポジトリに入れていない。
- 取得日（データの `accessedOn`）は、実際にダウンロードした日。
- 出典を足すときは、先に `data/sources.json` に登録し、利用規約を確かめてから取得する（ルール7）。規約で禁止されたスクレイピングはしない。

## API キー

- キーはリポジトリにも共有の環境設定にも置かない。
- BLS（米国労働統計局）の API は v1 ならキー不要。v2 を使うときだけ、自分の端末で環境変数 `BLS_API_KEY` を設定する。

## ファイル

| ファイル                                  | 取得元                                                                              | 作る指標                                                                                                                                                              |
| ----------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `toki_data/fetch_worldbank.py`            | 世界銀行 WDI（API）                                                                 | 日米の総人口・合計特殊出生率・実質GDP、日本のCPI・高齢化率・円ドル相場。P2 で日米の高齢化率・生産年齢人口の割合・インターネット利用率・携帯電話の契約数               |
| `toki_data/fetch_jp_estat.py`             | e-Stat（労働力調査、毎月勤労統計調査）                                              | 日本の完全失業率・名目賃金指数                                                                                                                                        |
| `toki_data/fetch_jp_boj.py`               | 日本銀行 時系列統計 API                                                             | 基準割引率および基準貸付利率（旧・公定歩合）                                                                                                                          |
| `toki_data/fetch_jp_mof_jgb.py`           | 財務省 国債金利情報                                                                 | 10年国債利回り                                                                                                                                                        |
| `toki_data/fetch_jp_mlit.py`              | 国土交通省（地価公示、建築着工統計）                                                | 住宅地の平均価格・新設住宅着工戸数                                                                                                                                    |
| `toki_data/fetch_us_frb_h15.py`           | FRB H.15                                                                            | FF金利・10年国債利回り                                                                                                                                                |
| `toki_data/fetch_us_bls.py`               | BLS API                                                                             | アメリカの失業率・CPI（CPI-U）                                                                                                                                        |
| `toki_data/fetch_us_fhfa.py`              | FHFA House Price Index                                                              | アメリカの住宅価格指数                                                                                                                                                |
| `toki_data/fetch_oecd.py`                 | OECD Data Explorer（SDMX API）                                                      | 日米の女性の労働力率・サービス業と工業で働く人の割合（P2）                                                                                                            |
| `toki_data/fetch_jp_estat_society.py`     | e-Stat（学校基本調査、国勢調査）                                                    | 日本の大学・短期大学への進学率・一人暮らし世帯の割合（P2）                                                                                                            |
| `toki_data/fetch_us_nces.py`              | NCES Digest of Education Statistics                                                 | アメリカの大学進学率（P2）                                                                                                                                            |
| `toki_data/fetch_us_census.py`            | Census Bureau（HH-4、四半期のEC統計）                                               | アメリカの一人暮らし世帯の割合・EC化率（P2）                                                                                                                          |
| `toki_data/spillover.py`                  | （計算のみ）                                                                        | 波及ルールの遅れの推定（`build_spillover.py` が使う）                                                                                                                 |
| `toki_data/fetch_projections.py`          | 社人研（全国・地域別の将来推計人口）、国連 WPP 2024                                 | 日本の総人口・高齢化率・生産年齢人口の割合・合計特殊出生率（高位・中位・低位）、舞台に選べる62の市区町の人口と年齢3区分の割合（中位）、アメリカの同じ指標（中位）。P7 |
| `toki_data/fetch_jp_municipal_housing.py` | e-Stat（国勢調査 2000〜2025年）、内閣府 災害対応資料集、兵庫県                      | 舞台に選べる62の市区町の住宅の建て方別の主世帯数、兵庫県の9市町の阪神・淡路大震災の全壊・半壊の棟数（第2段階：街並みビュー、P14）                                     |
| `build_influence_limits.py`               | 取得済みの国勢調査・商業統計・地価のデータ                                          | 阪神間の市どうしの伸び方の差から、主人公が街を動かせる範囲の上限（D8）                                                                                                |
| `toki_data/fetch_jp_mortality.py`         | 日本版死亡データベース、社人研の将来生命表                                          | 主人公の寿命の判定に使う、65〜104歳の死亡率（1985〜2100年）                                                                                                           |
| `toki_data/fetch_jp_early_years.py`       | 総務省統計局（人口推計・消費者物価指数・家計調査）、JILPT（毎月勤労統計の長期系列） | 1960年より前の人口・高齢化率・物価・現金給与総額・消費支出・世帯人員（P11）                                                                                           |
| `toki_data/fetch_jp_census_education.py`  | e-Stat（1990年の国勢調査）                                                          | 年代別の最終学歴の割合（P11。`build_tables.py` が使う）                                                                                                               |
| `toki_data/fetch_jp_hanshin_cities.py`    | 国勢調査の報告書、兵庫県（主要統計指標・推計人口）、西宮市統計書                    | 尼崎・西宮・芦屋・伊丹・川西・三田市と猪名川町の人口・世帯数（P12・P13）                                                                                              |
| `toki_data/fetch_jp_osaka_cities.py`      | 国勢調査、大阪市・豊中市・摂津市の統計                                              | 北摂の7市3町と大阪市の人口・世帯数（P13）                                                                                                                             |
| `toki_data/fetch_jp_kobe_kyoto.py`        | 神戸市統計書、兵庫県の推計人口、京都市の推計人口                                    | 神戸市・京都市の人口・世帯数（1950〜2025年の毎年と、1920〜1947年の国勢調査の年。P15）                                                                                 |
| `toki_data/fetch_jp_municipal_finance.py` | 総務省（市町村別決算状況調、地方財政状況調査）                                      | 宝塚市以外の61の市区町の普通会計の歳入と歳出（1988年度から。P12〜P14）                                                                                                |
| `toki_data/fetch_jp_stat_dashboard.py`    | 統計ダッシュボード（API。キー不要）                                                 | 62の市区町の2012年からの小売業の販売額。世帯数（1980〜1990年）と2025年の年齢3区分も、ほかのスクリプトがここから読む（P14）                                            |
| `toki_data/fetch_jp_town_industry.py`     | 統計ダッシュボード（API。キー不要）                                                 | 全国と62の市区町の、国勢調査の失業率・第2次産業の割合（1980〜2020年の5年ごと）と、製造業の従業者数（1980年から）（P21）                                               |
| `toki_data/fetch_jp_input_output.py`      | e-Stat（2020年の産業連関表）                                                        | 産業ごとの付加価値と、そのうち輸出が生んだ分（P21。`build_tables.py` が使う）                                                                                         |

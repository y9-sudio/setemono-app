# scripts/ — データの取得・整形スクリプト（開発時のみ）

CLAUDE.md 9章「外部データのファイルを、手でそのまま編集しない」にもとづき、`data/` の外部データはすべてここのスクリプトで作り直せるようにする。ゲームの実行時には使わない。

## 準備

Python 3.13 を使う。`.xls`（旧形式の Excel）を読む安全で保守されている npm パッケージが見当たらないため、データ整備だけ Python にしている。

```bash
python3 -m venv .venv
.venv/bin/pip install -r scripts/requirements.txt
```

## Windows（PC の `D:\claude\11_LIFEGAME`）での準備と実行

PowerShell で、空のフォルダ `D:\claude\11_LIFEGAME` に入って実行する。

```powershell
cd D:\claude\11_LIFEGAME
git clone https://github.com/y9-sudio/setemono-app.git .
py -3.13 -m venv .venv
.venv\Scripts\pip install -r scripts\requirements.txt
.venv\Scripts\python scripts\build_indicators.py --only us_bls
.venv\Scripts\python scripts\build_sources_md.py
pnpm install
pnpm test
```

- 出力ファイルの改行は LF に固定しているので、Windows で作り直しても差分は出ない。
- BLS の API が「1日の上限に達した」と返すときは、翌日（米国東部時間の0時以降）にもう一度実行する。

## 使い方（リポジトリのルートで）

```bash
.venv/bin/python scripts/build_indicators.py          # 主要指標を data/countries/*/indicators/ に書き出す
.venv/bin/python scripts/build_indicators.py --refresh # 保存済みの生データを使わずに取り直す
.venv/bin/python scripts/build_indicators.py --only us_bls
python3 scripts/build_sources_md.py                    # data/sources.json から data/SOURCES.md を作る
pnpm test                                              # できたデータがスキーマを通るか確かめる
```

- ダウンロードしたファイルは `data/raw/<出典ID>/` に保存して使い回す（API を高い頻度で呼ばないため）。`data/raw/` はリポジトリに入れていない。
- 取得日（データの `accessedOn`）は、実際にダウンロードした日。
- 出典を足すときは、先に `data/sources.json` に登録し、利用規約を確かめてから取得する（ルール7）。規約で禁止されたスクレイピングはしない。

## API キー

- キーはリポジトリにも共有の環境設定にも置かない。
- BLS（米国労働統計局）の API は v1 ならキー不要。v2 を使うときだけ、自分の端末で環境変数 `BLS_API_KEY` を設定する。

## ファイル

| ファイル                        | 取得元                                 | 作る指標                                                               |
| ------------------------------- | -------------------------------------- | ---------------------------------------------------------------------- |
| `toki_data/fetch_worldbank.py`  | 世界銀行 WDI（API）                    | 日米の総人口・合計特殊出生率・実質GDP、日本のCPI・高齢化率・円ドル相場 |
| `toki_data/fetch_jp_estat.py`   | e-Stat（労働力調査、毎月勤労統計調査） | 日本の完全失業率・名目賃金指数                                         |
| `toki_data/fetch_jp_boj.py`     | 日本銀行 時系列統計 API                | 基準割引率および基準貸付利率（旧・公定歩合）                           |
| `toki_data/fetch_jp_mof_jgb.py` | 財務省 国債金利情報                    | 10年国債利回り                                                         |
| `toki_data/fetch_jp_mlit.py`    | 国土交通省（地価公示、建築着工統計）   | 住宅地の平均価格・新設住宅着工戸数                                     |
| `toki_data/fetch_us_frb_h15.py` | FRB H.15                               | FF金利・10年国債利回り                                                 |
| `toki_data/fetch_us_bls.py`     | BLS API                                | アメリカの失業率・CPI（CPI-U）                                         |
| `toki_data/fetch_us_fhfa.py`    | FHFA House Price Index                 | アメリカの住宅価格指数                                                 |

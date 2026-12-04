"""出典台帳（data/sources.json）から data/SOURCES.md を作る。SOURCES.md は手で編集しない。

使い方（リポジトリのルートで）:
    python scripts/build_sources_md.py

「使うデータ」と「取得日」は、data/ 以下のデータファイルが出典IDを指している箇所から集める。
出力に作成日時は入れない（同じ入力なら同じ出力になるようにする）。
"""

from __future__ import annotations

import json
import pathlib
from collections import defaultdict
from typing import Any

ROOT = pathlib.Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
REGISTRY = DATA / "sources.json"
OUTPUT = DATA / "SOURCES.md"

STATUS_JA = {"confirmed": "確認済み", "needs_review": "要確認"}
REDISTRIBUTION_JA = {"allowed": "可", "not_allowed": "不可", "unknown": "不明（置かない）"}
METHOD_JA = {"api": "API", "file_download": "ファイルのダウンロード"}


def _walk_refs(value: Any, found: list[dict[str, str]]) -> None:
    if isinstance(value, dict):
        if "sourceId" in value and "accessedOn" in value:
            found.append(value)
        for child in value.values():
            _walk_refs(child, found)
    elif isinstance(value, list):
        for child in value:
            _walk_refs(child, found)


def _collect_usage() -> tuple[dict[str, list[str]], dict[str, str]]:
    used_by: dict[str, set[str]] = defaultdict(set)
    latest: dict[str, str] = {}
    for path in sorted(DATA.rglob("*.json")):
        if path == REGISTRY or "raw" in path.relative_to(DATA).parts:
            continue
        document = json.loads(path.read_text(encoding="utf-8"))
        refs: list[dict[str, str]] = []
        _walk_refs(document, refs)
        label = document.get("id", path.relative_to(DATA).as_posix())
        for ref in refs:
            used_by[ref["sourceId"]].add(label)
            if ref["accessedOn"] > latest.get(ref["sourceId"], ""):
                latest[ref["sourceId"]] = ref["accessedOn"]
    return {key: sorted(values) for key, values in used_by.items()}, latest


def _cell(text: str) -> str:
    return text.replace("|", "\\|").replace("\n", " ")


def render() -> str:
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    used_by, latest = _collect_usage()
    sources = registry["sources"]

    lines = [
        "# 出典とライセンスの一覧（SOURCES.md）",
        "",
        "<!-- このファイルは scripts/build_sources_md.py が data/sources.json から作る。手で編集しない。 -->",
        "",
        "CLAUDE.md のルール1（出典のない事実は入れない）とルール7（データの利用条件を守る）にもとづく台帳。",
        "出典の中身は `data/sources.json` に書き、各データは出典IDで指す（CLAUDE.md 5.6）。",
        "見つからなかったデータは `data/TODO.md` に書く。",
        "",
        "## 一覧",
        "",
        "| ID | 機関名 | ライセンス | 規約の確認 | 再配布 | 使うデータ |",
        "| --- | --- | --- | --- | --- | --- |",
    ]
    for record in sources:
        license_ = record["license"]
        uses = "、".join(f"`{u}`" for u in used_by.get(record["id"], [])) or "（まだない）"
        lines.append(
            f"| `{record['id']}` | {_cell(record['publisher'])} | {_cell(license_['name'])} | "
            f"{STATUS_JA[license_['status']]} | {REDISTRIBUTION_JA[license_['redistribution']]} | {uses} |"
        )

    lines += ["", "## 情報源の詳細", ""]
    for record in sources:
        license_ = record["license"]
        retrieval = record["retrieval"]
        lines += [
            f"### `{record['id']}`",
            "",
            f"- 機関名：{record['publisher']}",
            f"- 資料名：{record['title']}",
            f"- URL：{record['url']}",
            f"- 取得日：{latest.get(record['id'], '（未取得）')}（データファイルに記録された取得日のうち最新）",
            f"- ライセンス：{license_['name']}（{license_['url']}）",
            f"- 規約の確認：{STATUS_JA[license_['status']]}（{license_['checkedOn']}）",
            "- クレジット表示："
            + ("要（下の「ゲーム内クレジット」に載せる）" if license_["attributionRequired"] else "不要"),
        ]
        if "modificationNotice" in license_:
            lines.append(f"- 加工したことの表示：{license_['modificationNotice']}")
        lines += [
            f"- 再配布（生データをリポジトリに置くこと）：{REDISTRIBUTION_JA[license_['redistribution']]}",
            f"- 取得方法：{METHOD_JA[retrieval['method']]}（`{retrieval['script']}`）、"
            f"APIキー：{'要' if retrieval['keyRequired'] else '不要'}",
            "- 使うデータ："
            + ("、".join(f"`{u}`" for u in used_by.get(record["id"], [])) or "（まだない）"),
        ]
        if "note" in license_:
            lines.append(f"- 利用条件メモ：{license_['note']}")
        if "note" in record:
            lines.append(f"- 備考：{record['note']}")
        lines.append("")

    lines += ["## ゲーム内クレジット", "", "表示義務のあるものを、画面に出す文面どおりに並べる。", ""]
    for record in sources:
        license_ = record["license"]
        if license_["attributionRequired"]:
            lines.append(f"- {license_['attribution']}")
            if "modificationNotice" in license_:
                lines.append(f"  - {license_['modificationNotice']}")

    pending = [record for record in sources if record["license"]["status"] == "needs_review"]
    lines += ["", "## 規約の確認待ち", ""]
    if pending:
        lines.append("規約の本文を読めていない出典。確認が済むまで生データはリポジトリに置かない。")
        lines.append("")
        lines += [f"- `{record['id']}`：{record['license']['url']}" for record in pending]
    else:
        lines.append("（なし）")
    return "\n".join(lines) + "\n"


def main() -> None:
    OUTPUT.write_text(render(), encoding="utf-8", newline="\n")
    print(f"書き出し: {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

"""Penn World Table 11.0 から、購買力平価でそろえた実質 GDP を作る（P2：日本の「追いつき」の計算、P19：中国・韓国・ドイツ）。

- 入手先：DataverseNL（doi:10.34894/FABVLR）。データセットの情報（API）からファイル pwt110.xlsx の
  ID と SHA-1 を読み、ダウンロードしたファイルの SHA-1 が一致することを確かめてから使う。
- 使う変数：rgdpo（Output-side real GDP at chained PPPs、百万ドル、2021年価格）。PWT の利用者向けの説明では、
  国の間の生産能力の比較と、その時間の変化の両方に使う変数。
- 値は 1950〜2023年（PWT 11.0 の範囲）。2024年以降はない。
"""

from __future__ import annotations

import hashlib
import io
import json

import openpyxl

from .common import Series, download, make_points, source_ref

SOURCE_ID = "ggdc-pwt-11"
DOI = "doi:10.34894/FABVLR"
DATASET_API = f"https://dataverse.nl/api/datasets/:persistentId/?persistentId={DOI}"
FILE_API = "https://dataverse.nl/api/access/datafile/{file_id}"
FILENAME = "pwt110.xlsx"

COUNTRIES = {"JP": "JPN", "US": "USA", "CN": "CHN", "KR": "KOR", "DE": "DEU"}
VARIABLE = "rgdpo"
EXPECTED_DEFINITION = "Output-side real GDP at chained PPPs (in mil. 2021US$)"


def _file_entry() -> tuple[int, str]:
    got = download(DATASET_API, SOURCE_ID, "dataset.json")
    payload = json.loads(got.body)
    version = payload["data"]["latestVersion"]
    license_name = (version.get("license") or {}).get("name")
    if license_name != "CC-BY-4.0":
        raise ValueError(f"ライセンスが CC-BY-4.0 ではありません: {license_name!r}（規約を確かめ直す）")
    for entry in version["files"]:
        data_file = entry["dataFile"]
        if data_file["filename"] == FILENAME:
            checksum = data_file.get("checksum") or {}
            if checksum.get("type") != "SHA-1":
                raise ValueError(f"{FILENAME} の SHA-1 がデータセットの情報にありません")
            return int(data_file["id"]), str(checksum["value"])
    raise ValueError(f"{FILENAME} がデータセットにありません")


def build() -> list[Series]:
    file_id, sha1 = _file_entry()

    def _check(body: bytes) -> None:
        if hashlib.sha1(body).hexdigest() != sha1:
            raise ValueError(f"{FILENAME} の SHA-1 がデータセットの情報と一致しません")

    got = download(FILE_API.format(file_id=file_id), SOURCE_ID, FILENAME, validate=_check)
    _check(got.body)  # 保存済みのファイルを使うときも確かめる

    workbook = openpyxl.load_workbook(io.BytesIO(got.body), read_only=True, data_only=True)
    definitions = {
        row[0]: row[1] for row in workbook["Legend"].iter_rows(values_only=True) if row and row[0]
    }
    if definitions.get(VARIABLE) != EXPECTED_DEFINITION:
        raise ValueError(f"{VARIABLE} の定義が想定と違います: {definitions.get(VARIABLE)!r}")

    values: dict[str, dict[int, float]] = {place: {} for place in COUNTRIES}
    header: dict[str, int] | None = None
    iso_to_place = {iso: place for place, iso in COUNTRIES.items()}
    for row in workbook["Data"].iter_rows(values_only=True):
        if header is None:
            header = {str(name): index for index, name in enumerate(row)}
            continue
        place = iso_to_place.get(str(row[header["countrycode"]]))
        value = row[header[VARIABLE]]
        if place is not None and isinstance(value, (int, float)):
            values[place][int(row[header["year"]])] = float(value)

    out: list[Series] = []
    for place, by_year in values.items():
        points, missing = make_points(by_year)
        out.append(
            Series(
                id=f"{place.lower()}.real_gdp_ppp",
                place=place,
                title="実質GDP（購買力平価、Penn World Table）",
                unit="百万ドル",
                period="calendar_year",
                aggregation="annual_flow",
                price_basis={"kind": "real", "baseYear": 2021},
                points=points,
                sources=[
                    source_ref(
                        SOURCE_ID,
                        got,
                        f"pwt110.xlsx のシート Data、countrycode={COUNTRIES[place]}、変数 {VARIABLE}",
                    )
                ],
                note=(
                    "Output-side real GDP at chained PPPs（2021年の米ドル、購買力平価）。"
                    + (
                        "日米の生産性の水準を比べるために使う（成長率そのものは jp.real_gdp・us.real_gdp を使う）。"
                        if place in ("JP", "US")
                        else "アメリカとの生産性の水準の差を比べるために使う（成長率そのものは real_gdp を使う）。"
                    )
                ),
                missing_years=missing,
            )
        )
    return out

"""住宅ローンの金利の土台になる2本の系列を作る（P5）。

- 旧住宅金融公庫の融資の基準金利（住宅金融支援機構「（参考）旧公庫融資基準金利の推移」、PDF 4枚、
  1975年〜2020年2月）。公的な全期間固定金利のローンの金利として使う。
- 短期プライムレート（日本銀行「プライムレート（主要行）の推移」、HTML 3ページ、1966年〜）。
  民間の変動金利のローンの金利の土台として使う（上乗せ幅はエンジンの設定値）。

どちらも「実施日」ごとの金利の改定の表なので、各年の7月1日に有効だった金利を、その年の値にする
（制度の表と同じ基準日。packages/engine/src/rules/lookup.ts の referenceDate）。
表の「↓」は、上の行と同じ金利という意味。

機構と日本銀行の規約では、表の無断の転載・改変はできない（引用・出所の明記は可）。年ごとの金利の数値だけを
計算と表示に使い、表そのものは載せない。生データ（PDF・HTML）は data/raw/ にだけ置く（リポジトリに入れない）。
"""

from __future__ import annotations

import html
import io
import math
import re
import unicodedata

import pypdf

from .common import Downloaded, Series, download, era_to_year, make_points, source_ref

JHF_SOURCE_ID = "jp-jhf-kouko-base-rate"
JHF_BASE = "https://jhffaq.jp/jhffaq/jhf/web/knowledge/211/0/"
JHF_FILES = ["100506193.pdf", "100506194.pdf", "100506195.pdf", "300201875.pdf"]
JHF_TITLE = "（参考）旧公庫融資基準金利の推移"

BOJ_SOURCE_ID = "jp-boj-prime-rate"
BOJ_BASE = "https://www.boj.or.jp/statistics/dl/loan/prime/"
BOJ_PAGES = ["primeold.htm", "primeold2.htm", "prime.htm"]

ERAS = {"S": "昭和", "H": "平成", "R": "令和"}
REFERENCE_MONTH_DAY = (7, 1)

Date = tuple[int, int, int]


def _value_token(token: str) -> float | str | None:
    """金利の欄を読む。数値、"↓"（上と同じ）、None（空欄・対象外）。"""
    if token == "↓":
        return "↓"
    if token.startswith("不定"):
        return "不定"  # 最も多くの銀行が採用した金利が1つに決まらない期間（日本銀行の注）
    if token in {".", "-", "－", "--"}:
        return None
    if re.fullmatch(r"\d+\.\d+", token):
        return float(token)
    raise ValueError(f"金利の欄を読めません: {token!r}")


# ---------------------------------------------------------------------------
# 旧公庫融資基準金利（PDF）
# ---------------------------------------------------------------------------

JHF_DATE = re.compile(r"^([SHR])(\d{1,2})(?:\.(\d{2})\.(\d{2}))?$")


def _jhf_rows(text: str) -> list[tuple[Date | None, float | str | None]]:
    """PDF の本文から（実施日、基準金利）の行を読む。1行に左右2つの表の行が並んでいる。"""
    text = unicodedata.normalize("NFKC", text)
    text = re.sub(r"\(\*\d?\)", " ", text)  # 注の印 (*1) (*) を外す
    rows: list[tuple[Date | None, float | str | None]] = []
    for line in text.splitlines():
        tokens = line.split()
        i = 0
        while i < len(tokens):
            match = JHF_DATE.match(tokens[i])
            if match is None:
                i += 1
                continue
            values = tokens[i + 1 : i + 6]
            if len(values) < 5:
                raise ValueError(f"金利の欄が5つありません: {line!r}")
            era, year_in_era, month, day = match.groups()
            year = era_to_year(ERAS[era], int(year_in_era))
            date = None if month is None else (year, int(month), int(day))
            rows.append((date if date else (year, 0, 0), _value_token(values[0])))
            i += 6
    return rows


def _jhf() -> tuple[dict[Date, float], list[Downloaded]]:
    changes: dict[Date, float] = {}
    gots: list[Downloaded] = []
    for name in JHF_FILES:
        got = download(JHF_BASE + name, JHF_SOURCE_ID, name)
        gots.append(got)
        reader = pypdf.PdfReader(io.BytesIO(got.body))
        if reader.is_encrypted:
            reader.decrypt("")
        text = "\n".join(page.extract_text() or "" for page in reader.pages)
        if "旧公庫融資基準金利の推移" not in text.replace(" ", ""):
            raise ValueError(f"{name} は旧公庫融資基準金利の表ではありません")
        rows = _jhf_rows(text)
        # 左右の表が1行に混ざっているので、日付の順に並べ直してから「↓」を解く
        rows.sort(key=lambda row: row[0] or (0, 0, 0))
        previous: float | None = None
        for date, value in rows:
            if value == "↓":
                if previous is None:
                    raise ValueError(f"{name}: 最初の行が「↓」です")
                value = previous
            if value is None:
                continue
            assert isinstance(value, float) and date is not None
            changes[date] = value
            previous = value
    return changes, gots


# ---------------------------------------------------------------------------
# 短期プライムレート（HTML）
# ---------------------------------------------------------------------------

BOJ_DATE = re.compile(r"\((\d{4})\)年\s*(\d{1,2})月\s*(\d{1,2})日")


def _boj_rows(page: str, body: str) -> list[tuple[Date, float | str | None]]:
    table = body[body.index("<tbody>") : body.index("</tbody>")]
    rows: list[tuple[Date, float | str | None]] = []
    for row in re.findall(r"<tr>(.*?)</tr>", table, flags=re.S):
        cells = [
            unicodedata.normalize("NFKC", html.unescape(re.sub(r"<[^>]+>", "", cell))).strip()
            # 実施日の欄は td のページと th のページがある
            for cell in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", row, flags=re.S)
        ]
        match = BOJ_DATE.search(cells[0])
        if match is None:
            raise ValueError(f"{page}: 実施日を読めません: {cells[0]!r}")
        date = (int(match.group(1)), int(match.group(2)), int(match.group(3)))
        first = cells[1].split("(")[0].strip()  # 「1.500 (2000年8月24日)」のような注を外す
        rows.append((date, _value_token(first) if first else None))
    return rows


def _boj() -> tuple[dict[Date, float], list[Downloaded]]:
    changes: dict[Date, float] = {}
    gots: list[Downloaded] = []
    previous: float | None = None
    for page in BOJ_PAGES:
        got = download(BOJ_BASE + page, BOJ_SOURCE_ID, page)
        gots.append(got)
        body = got.body.decode("utf-8")
        header = body[body.index("<thead>") : body.index("</thead>")]
        expected = "短期貸出金利" if page == "primeold.htm" else "最頻値"
        if expected not in header:
            raise ValueError(f"{page}: 2列目が {expected} ではありません")
        for date, value in sorted(_boj_rows(page, body)):
            if value == "↓":
                if previous is None and changes:
                    raise ValueError(f"{page}: 値の決まらない行の次が「↓」です: {date}")
                value = previous
            if value == "不定":
                changes[date] = math.nan  # この日からは値なし（次の改定まで）
                previous = None
                continue
            if value is None:
                continue
            assert isinstance(value, float)
            changes[date] = value
            previous = value
    return changes, gots


def _as_of_reference(changes: dict[Date, float], first_year: int, last_date: Date) -> dict[int, float]:
    """各年の7月1日に有効だった金利。表の期間（最初の改定日〜最後に確かめられる日）の中の年だけ。"""
    ordered = sorted(changes.items())
    out: dict[int, float] = {}
    for year in range(first_year, last_date[0] + 1):
        reference = (year, *REFERENCE_MONTH_DAY)
        if reference > last_date:
            break
        effective = [value for date, value in ordered if date <= reference]
        if effective and not math.isnan(effective[-1]):
            out[year] = effective[-1]
    return out


def build() -> list[Series]:
    jhf_changes, jhf_gots = _jhf()
    # 年だけの行（S50、S58）は月日がない（年の途中の改定かどうかわからない）ので、日付のある行だけを使う。
    # 1976年4月1日の行は「↓」（S50 の値のまま）なので、1976年から値がある。表の更新は2020年2月末で終わっている
    jhf_values = _as_of_reference(
        {d: v for d, v in jhf_changes.items() if d[1] != 0}, 1976, (2020, 2, 29)
    )
    jhf_points, jhf_missing = make_points(jhf_values)

    boj_changes, boj_gots = _boj()
    last_boj = max(boj_changes)
    boj_values = _as_of_reference(boj_changes, min(boj_changes)[0], (last_boj[0], 12, 31))
    boj_points, boj_missing = make_points(boj_values)

    return [
        Series(
            id="jp.housing_finance_agency_base_rate",
            place="JP",
            title="旧住宅金融公庫の融資の基準金利",
            unit="%（年率）",
            period="calendar_year",
            aggregation="point_in_time",
            reference_date="07-01",
            price_basis={"kind": "nominal"},
            points=jhf_points,
            sources=[
                source_ref(JHF_SOURCE_ID, got, f"{JHF_TITLE}（{name}）の「基準金利」の欄")
                for name, got in zip(JHF_FILES, jhf_gots, strict=True)
            ],
            note=(
                "実施日ごとの改定の表から、各年7月1日に有効だった基準金利をその年の値にした。"
                "1976年は、1975年（月日の記載なし）から変わっていない値。2007年に住宅金融公庫は住宅金融支援機構になり、"
                "表の題も「旧公庫融資基準金利」。表の更新は2020年2月末で終わっている。"
            ),
            missing_years=jhf_missing,
        ),
        Series(
            id="jp.short_term_prime_rate",
            place="JP",
            title="短期プライムレート（主要行、最頻値）",
            unit="%（年率）",
            period="calendar_year",
            aggregation="point_in_time",
            reference_date="07-01",
            price_basis={"kind": "nominal"},
            points=boj_points,
            sources=[
                source_ref(BOJ_SOURCE_ID, got, f"プライムレート（主要行）の推移（{page}）、2列目")
                for page, got in zip(BOJ_PAGES, boj_gots, strict=True)
            ],
            note=(
                "実施日ごとの改定の表から、各年7月1日に有効だった金利をその年の値にした。"
                "1989年1月以降は、都市銀行が短期プライムレートとして決めた金利のうち最も多くの銀行が採用した金利（最頻値）。"
                "1988年までは「短期貸出金利」（臨時金利調整法の範囲内で各行が自主的に決めた金利）で、決め方が違う"
                "（1989年1月23日から、調達コストなどをもとにする方式に変わった）。"
            ),
            missing_years=boj_missing,
        ),
    ]

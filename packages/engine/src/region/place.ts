/**
 * 地域・市町村の指標やカードのうち、舞台（regionPlace）にあてはまるものか。
 * 舞台そのもの（"JP-28214"）と、それを含む上の地域（"JP-28"＝兵庫県）のものを使う。
 * 国（"JP"）と世界は別に扱うので、ここでは使わない。
 */
export function appliesToRegion(place: string, regionPlace: string): boolean {
  if (!place.includes("-")) return false;
  return (
    regionPlace === place || regionPlace.startsWith(`${place}-`) || isParentCode(place, regionPlace)
  );
}

/**
 * 都道府県コードと市区町村コードの親子関係（"JP-28" は "JP-28214" の親）。
 * 全国地方公共団体コードは、市区町村コードの上2桁が都道府県コード。
 */
function isParentCode(parent: string, child: string): boolean {
  const parentMatch = /^([A-Z]{2})-(\d{2})$/.exec(parent);
  const childMatch = /^([A-Z]{2})-(\d{5})$/.exec(child);
  if (parentMatch === null || childMatch === null) return false;
  return (
    parentMatch[1] === childMatch[1] && childMatch[2]?.startsWith(parentMatch[2] ?? "") === true
  );
}

/**
 * 政令指定都市の区のコードの範囲（全国地方公共団体コード）。舞台の市 → [最初, 最後]。
 * 区のデータしかないもの（境界・家を買う場所）を、市のものとして扱うために使う（P13・P15・P16）。
 * 神戸市・京都市は、区の番号のうち使われていないものもふくむ（市の番号は 28100・26100 で、ほかの市は 201 から）。
 * scripts/toki_data/fetch_jp_ksj_land_price.py （common.py の CITY_WARDS）と同じ範囲。
 */
const WARDS_OF_CITY: Readonly<Record<string, readonly [string, string]>> = {
  "JP-01100": ["JP-01101", "JP-01110"],
  "JP-04100": ["JP-04101", "JP-04105"],
  "JP-11100": ["JP-11101", "JP-11110"],
  "JP-12100": ["JP-12101", "JP-12106"],
  "JP-14100": ["JP-14101", "JP-14118"],
  "JP-14130": ["JP-14131", "JP-14137"],
  "JP-14150": ["JP-14151", "JP-14153"],
  "JP-15100": ["JP-15101", "JP-15108"],
  "JP-22100": ["JP-22101", "JP-22103"],
  "JP-22130": ["JP-22131", "JP-22140"],
  "JP-23100": ["JP-23101", "JP-23116"],
  "JP-26100": ["JP-26101", "JP-26199"],
  "JP-27100": ["JP-27101", "JP-27139"],
  "JP-27140": ["JP-27141", "JP-27147"],
  "JP-28100": ["JP-28101", "JP-28199"],
  "JP-33100": ["JP-33101", "JP-33104"],
  "JP-34100": ["JP-34101", "JP-34108"],
  "JP-40100": ["JP-40101", "JP-40109"],
  "JP-40130": ["JP-40131", "JP-40137"],
  "JP-43100": ["JP-43101", "JP-43105"],
};

/** その場所（市区町村）が、舞台の市区町の中か。政令指定都市は、どの区でも市の中とする。 */
export function isInHomeTown(place: string, homePlace: string): boolean {
  if (place === homePlace) return true;
  const wards = WARDS_OF_CITY[homePlace];
  return (
    wards !== undefined &&
    place.length === homePlace.length &&
    place >= wards[0] &&
    place <= wards[1]
  );
}

/** 市ではなく町や村か。全国地方公共団体コードの下3桁は、市が201〜299、町村が301から（P13）。 */
export function isTownOrVillage(place: string): boolean {
  const code = /^[A-Z]{2}-\d{2}(\d{3})$/.exec(place)?.[1];
  return code !== undefined && Number(code) >= 301;
}

/** 東京の特別区か（コードの下3桁が101〜123。P16）。政令指定都市の区とちがい、区長と区議会を選挙で選ぶ。 */
export function isSpecialWard(place: string): boolean {
  const code = /^JP-13(\d{3})$/.exec(place)?.[1];
  return code !== undefined && Number(code) >= 101 && Number(code) <= 123;
}

/** 舞台が市・区・町のどれか。画面の言い方に使う（P16）。 */
export function municipalityKind(place: string): "市" | "区" | "町" {
  if (isSpecialWard(place)) return "区";
  return isTownOrVillage(place) ? "町" : "市";
}

/** 「市議会議員」「市長」などの言い方を、舞台が町なら「町議会議員」「町長」、東京の区なら「区議会議員」「区長」にする（P13・P16）。 */
export function officeText(text: string, homePlace: string): string {
  const kind = municipalityKind(homePlace);
  if (kind === "市") return text;
  return text
    .replaceAll("市議会", `${kind}議会`)
    .replaceAll("市長", `${kind}長`)
    .replaceAll("市役所", kind === "町" ? "町役場" : "区役所");
}

/** 舞台で起きた出来事として扱うカードの場所か（世界・国はどこでも、地域・市町村は舞台のものだけ。P12）。 */
export function concernsRegion(cardPlace: string, regionPlace: string): boolean {
  return !cardPlace.includes("-") || appliesToRegion(cardPlace, regionPlace);
}

/**
 * 場所つきのデータの一覧を、舞台ごとに1度だけ絞りこんで使い回す（毎年、全部の市のデータを見直さないため）。
 * もとの一覧は変えないものとして扱う。
 */
export function cachedByRegion<T extends { readonly place: string }>(
  matches: (place: string, regionPlace: string) => boolean,
): (items: readonly T[], regionPlace: string) => readonly T[] {
  const cache = new WeakMap<readonly T[], Map<string, readonly T[]>>();
  return (items, regionPlace) => {
    let byPlace = cache.get(items);
    if (byPlace === undefined) {
      byPlace = new Map();
      cache.set(items, byPlace);
    }
    let found = byPlace.get(regionPlace);
    if (found === undefined) {
      found = items.filter((item) => matches(item.place, regionPlace));
      byPlace.set(regionPlace, found);
    }
    return found;
  };
}

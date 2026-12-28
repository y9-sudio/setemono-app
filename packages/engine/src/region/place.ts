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

/**
 * 舞台に選べる市（P12）。データは data/regions/ の下の、市ごとのフォルダにある。
 * 市を足すときは、scripts/toki_data/common.py の HANSHIN_CITIES とデータを先に用意する。
 */
export const HOME_PLACES = [
  { id: "JP-28202", name: "尼崎市" },
  { id: "JP-28204", name: "西宮市" },
  { id: "JP-28206", name: "芦屋市" },
  { id: "JP-28207", name: "伊丹市" },
  { id: "JP-28214", name: "宝塚市" },
  { id: "JP-28217", name: "川西市" },
] as const;

export const DEFAULT_HOME_PLACE = "JP-28214";

/** 場所コードの市の名前。一覧にない場所は、コードのまま返す。 */
export function homePlaceName(place: string): string {
  return HOME_PLACES.find(({ id }) => id === place)?.name ?? place;
}

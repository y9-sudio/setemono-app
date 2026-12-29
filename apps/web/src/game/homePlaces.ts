/**
 * 舞台に選べる市町（P12・P13・P15）。データは data/regions/ の下の、市町ごとのフォルダにある。
 * 市町を足すときは、scripts/toki_data/common.py の HOME_PLACES とデータを先に用意する。
 */
export const HOME_PLACES = [
  { id: "JP-28100", name: "神戸市" },
  { id: "JP-28202", name: "尼崎市" },
  { id: "JP-28204", name: "西宮市" },
  { id: "JP-28206", name: "芦屋市" },
  { id: "JP-28207", name: "伊丹市" },
  { id: "JP-28214", name: "宝塚市" },
  { id: "JP-28217", name: "川西市" },
  { id: "JP-28219", name: "三田市" },
  { id: "JP-28301", name: "猪名川町" },
  { id: "JP-27203", name: "豊中市" },
  { id: "JP-27204", name: "池田市" },
  { id: "JP-27205", name: "吹田市" },
  { id: "JP-27207", name: "高槻市" },
  { id: "JP-27211", name: "茨木市" },
  { id: "JP-27220", name: "箕面市" },
  { id: "JP-27224", name: "摂津市" },
  { id: "JP-27301", name: "島本町" },
  { id: "JP-27321", name: "豊能町" },
  { id: "JP-27322", name: "能勢町" },
  { id: "JP-27100", name: "大阪市" },
  { id: "JP-26100", name: "京都市" },
] as const;

/** 選ぶ欄での分け方（場所コードの上2桁が都道府県）。 */
export const HOME_PLACE_GROUPS = [
  {
    label: "兵庫県（阪神間・三田・神戸市）",
    places: HOME_PLACES.filter(({ id }) => id.startsWith("JP-28")),
  },
  {
    label: "大阪府（北摂・大阪市）",
    places: HOME_PLACES.filter(({ id }) => id.startsWith("JP-27")),
  },
  {
    label: "京都府（京都市）",
    places: HOME_PLACES.filter(({ id }) => id.startsWith("JP-26")),
  },
] as const;

export const DEFAULT_HOME_PLACE = "JP-28214";

/** 場所コードの市町の名前。一覧にない場所は、コードのまま返す。 */
export function homePlaceName(place: string): string {
  return HOME_PLACES.find(({ id }) => id === place)?.name ?? place;
}

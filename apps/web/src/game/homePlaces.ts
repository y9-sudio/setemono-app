/**
 * 舞台に選べる市区町（P12・P13・P15・P16）。データは data/regions/ の下の、市区町ごとのフォルダ（dir）にある。
 * 市区町を足すときは、scripts/toki_data/common.py の HOME_PLACES・REGION_DIRS とデータを先に用意する。
 */
export const HOME_PLACES = [
  { id: "JP-28100", name: "神戸市", dir: "jp-hyogo-kobe" },
  { id: "JP-28202", name: "尼崎市", dir: "jp-hanshin-amagasaki" },
  { id: "JP-28204", name: "西宮市", dir: "jp-hanshin-nishinomiya" },
  { id: "JP-28206", name: "芦屋市", dir: "jp-hanshin-ashiya" },
  { id: "JP-28207", name: "伊丹市", dir: "jp-hanshin-itami" },
  { id: "JP-28214", name: "宝塚市", dir: "jp-hanshin" },
  { id: "JP-28217", name: "川西市", dir: "jp-hanshin-kawanishi" },
  { id: "JP-28219", name: "三田市", dir: "jp-hanshin-sanda" },
  { id: "JP-28301", name: "猪名川町", dir: "jp-hanshin-inagawa" },
  { id: "JP-27100", name: "大阪市", dir: "jp-osaka-osaka" },
  { id: "JP-27140", name: "堺市", dir: "jp-osaka-sakai" },
  { id: "JP-27203", name: "豊中市", dir: "jp-hokusetsu-toyonaka" },
  { id: "JP-27204", name: "池田市", dir: "jp-hokusetsu-ikeda" },
  { id: "JP-27205", name: "吹田市", dir: "jp-hokusetsu-suita" },
  { id: "JP-27207", name: "高槻市", dir: "jp-hokusetsu-takatsuki" },
  { id: "JP-27211", name: "茨木市", dir: "jp-hokusetsu-ibaraki" },
  { id: "JP-27220", name: "箕面市", dir: "jp-hokusetsu-minoh" },
  { id: "JP-27224", name: "摂津市", dir: "jp-hokusetsu-settsu" },
  { id: "JP-27301", name: "島本町", dir: "jp-hokusetsu-shimamoto" },
  { id: "JP-27321", name: "豊能町", dir: "jp-hokusetsu-toyono" },
  { id: "JP-27322", name: "能勢町", dir: "jp-hokusetsu-nose" },
  { id: "JP-26100", name: "京都市", dir: "jp-kyoto-kyoto" },
  { id: "JP-26204", name: "宇治市", dir: "jp-kyoto-uji" },
  { id: "JP-26206", name: "亀岡市", dir: "jp-kyoto-kameoka" },
  { id: "JP-26207", name: "城陽市", dir: "jp-kyoto-joyo" },
  { id: "JP-26208", name: "向日市", dir: "jp-kyoto-muko" },
  { id: "JP-26209", name: "長岡京市", dir: "jp-kyoto-nagaokakyo" },
  { id: "JP-26210", name: "八幡市", dir: "jp-kyoto-yawata" },
  { id: "JP-26211", name: "京田辺市", dir: "jp-kyoto-kyotanabe" },
  { id: "JP-25201", name: "大津市", dir: "jp-shiga-otsu" },
  { id: "JP-29201", name: "奈良市", dir: "jp-nara-nara" },
  { id: "JP-30201", name: "和歌山市", dir: "jp-wakayama-wakayama" },
  { id: "JP-13104", name: "新宿区", dir: "jp-tokyo-shinjuku" },
  { id: "JP-13108", name: "江東区", dir: "jp-tokyo-koto" },
  { id: "JP-13112", name: "世田谷区", dir: "jp-tokyo-setagaya" },
  { id: "JP-14100", name: "横浜市", dir: "jp-kanagawa-yokohama" },
  { id: "JP-14130", name: "川崎市", dir: "jp-kanagawa-kawasaki" },
  { id: "JP-14150", name: "相模原市", dir: "jp-kanagawa-sagamihara" },
  { id: "JP-11100", name: "さいたま市", dir: "jp-saitama-saitama" },
  { id: "JP-12100", name: "千葉市", dir: "jp-chiba-chiba" },
  { id: "JP-08201", name: "水戸市", dir: "jp-ibaraki-mito" },
  { id: "JP-09201", name: "宇都宮市", dir: "jp-tochigi-utsunomiya" },
  { id: "JP-10201", name: "前橋市", dir: "jp-gunma-maebashi" },
  { id: "JP-01100", name: "札幌市", dir: "jp-hokkaido-sapporo" },
  { id: "JP-01202", name: "函館市", dir: "jp-hokkaido-hakodate" },
  { id: "JP-01204", name: "旭川市", dir: "jp-hokkaido-asahikawa" },
  { id: "JP-04100", name: "仙台市", dir: "jp-miyagi-sendai" },
  { id: "JP-15100", name: "新潟市", dir: "jp-niigata-niigata" },
  { id: "JP-23100", name: "名古屋市", dir: "jp-aichi-nagoya" },
  { id: "JP-22100", name: "静岡市", dir: "jp-shizuoka-shizuoka" },
  { id: "JP-22130", name: "浜松市", dir: "jp-shizuoka-hamamatsu" },
  { id: "JP-33100", name: "岡山市", dir: "jp-okayama-okayama" },
  { id: "JP-34100", name: "広島市", dir: "jp-hiroshima-hiroshima" },
  { id: "JP-40100", name: "北九州市", dir: "jp-fukuoka-kitakyushu" },
  { id: "JP-40130", name: "福岡市", dir: "jp-fukuoka-fukuoka" },
  { id: "JP-40203", name: "久留米市", dir: "jp-fukuoka-kurume" },
  { id: "JP-43100", name: "熊本市", dir: "jp-kumamoto-kumamoto" },
  { id: "JP-43216", name: "合志市", dir: "jp-kumamoto-koshi" },
  { id: "JP-43403", name: "大津町", dir: "jp-kumamoto-ozu" },
  { id: "JP-43404", name: "菊陽町", dir: "jp-kumamoto-kikuyo" },
  { id: "JP-47201", name: "那覇市", dir: "jp-okinawa-naha" },
  { id: "JP-47211", name: "沖縄市", dir: "jp-okinawa-okinawa" },
] as const;

/** 場所コードの上2桁（都道府県）で選ぶ。 */
function inPrefectures(...codes: readonly string[]) {
  return HOME_PLACES.filter(({ id }) => codes.includes(id.slice(3, 5)));
}

/** 選ぶ欄での分け方。 */
export const HOME_PLACE_GROUPS = [
  { label: "宝塚市と阪神間・神戸市（兵庫県）", places: inPrefectures("28") },
  { label: "大阪府（北摂・大阪市・堺市）", places: inPrefectures("27") },
  { label: "京都府（京都市・府の南部）", places: inPrefectures("26") },
  { label: "滋賀県・奈良県・和歌山県", places: inPrefectures("25", "29", "30") },
  { label: "東京都", places: inPrefectures("13") },
  { label: "神奈川県・埼玉県・千葉県", places: inPrefectures("14", "11", "12") },
  { label: "茨城県・栃木県・群馬県", places: inPrefectures("08", "09", "10") },
  { label: "北海道", places: inPrefectures("01") },
  { label: "宮城県・新潟県", places: inPrefectures("04", "15") },
  { label: "愛知県・静岡県", places: inPrefectures("23", "22") },
  { label: "岡山県・広島県", places: inPrefectures("33", "34") },
  { label: "福岡県", places: inPrefectures("40") },
  { label: "熊本県", places: inPrefectures("43") },
  { label: "沖縄県", places: inPrefectures("47") },
] as const;

export const DEFAULT_HOME_PLACE = "JP-28214";

/** 場所コードの市区町の名前。一覧にない場所は、コードのまま返す。 */
export function homePlaceName(place: string): string {
  return HOME_PLACES.find(({ id }) => id === place)?.name ?? place;
}

/** 事実カードの場所のうち、市区町でないものの名前。都道府県は、舞台に選べる市区町のあるところだけ。 */
const WIDE_PLACE_NAMES: Readonly<Record<string, string>> = {
  WORLD: "世界",
  JP: "日本",
  US: "アメリカ",
  CN: "中国",
  KR: "韓国",
  DE: "ドイツ",
  "JP-01": "北海道",
  "JP-04": "宮城県",
  "JP-08": "茨城県",
  "JP-09": "栃木県",
  "JP-10": "群馬県",
  "JP-11": "埼玉県",
  "JP-12": "千葉県",
  "JP-13": "東京都",
  "JP-14": "神奈川県",
  "JP-15": "新潟県",
  "JP-22": "静岡県",
  "JP-23": "愛知県",
  "JP-25": "滋賀県",
  "JP-26": "京都府",
  "JP-27": "大阪府",
  "JP-28": "兵庫県",
  "JP-29": "奈良県",
  "JP-30": "和歌山県",
  "JP-33": "岡山県",
  "JP-34": "広島県",
  "JP-40": "福岡県",
  "JP-43": "熊本県",
  "JP-47": "沖縄県",
};

/** 事実カードの場所の名前（世界・国・都道府県・市区町）。一覧にない場所は、コードのまま返す。 */
export function cardPlaceName(place: string): string {
  return WIDE_PLACE_NAMES[place] ?? homePlaceName(place);
}

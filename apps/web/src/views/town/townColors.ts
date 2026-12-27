import type { FigureAge, Look } from "./townModel";

/** 模型の色（飾りの決まり）。未来は地図のシナリオと同じ紫系、古い値は灰色、改変世界は赤系で見分ける。 */
export interface BuildingPalette {
  readonly walls: readonly string[];
  readonly roofs: readonly string[];
  readonly windows: string;
}

export const BUILDING_PALETTES: Readonly<Record<Look, BuildingPalette>> = {
  fact: {
    walls: ["#fbf4e6", "#f4e5cf", "#e8eef2", "#f6e3da"],
    roofs: ["#b7543d", "#4f6580", "#7a5a44", "#3f7268"],
    windows: "#6f8ea6",
  },
  stale: {
    walls: ["#dfe2e5", "#d5d9dd"],
    roofs: ["#9aa1a8", "#8b9299"],
    windows: "#a9b1b8",
  },
  future: {
    walls: ["#f3effe", "#e6defb", "#ebe6fa"],
    roofs: ["#8f82cf", "#7566b8", "#a497dd"],
    windows: "#9d90d6",
  },
  counterfactual: {
    walls: ["#fdeeee", "#fbe0e0"],
    roofs: ["#c26a6a", "#a94f4f"],
    windows: "#cf8f8f",
  },
};

/** 主人公の影響で増えた住まい・店（D8）。史実・未来・改変世界のどの色とも違う緑 */
export const INFLUENCE_PALETTE: BuildingPalette = {
  walls: ["#d8f7e6", "#c4f0d9"],
  roofs: ["#12b76a", "#0f9d5c"],
  windows: "#5cc795",
};

/** 種類のわからない住まいの屋根 */
export const UNKNOWN_ROOF = "#8f979e";

export const FIGURE_COLORS: Readonly<Record<FigureAge, string>> = {
  child: "#f2b705",
  working: "#2f6fc4",
  elderly: "#b0479a",
  unknown: "#8f979e",
};

export const LOOK_LABELS: Readonly<Record<Look, string>> = {
  fact: "色つき：史実の値",
  stale: "灰色：古い値のまま",
  future: "紫：未来（推計・仮定）",
  counterfactual: "赤：改変世界",
};

export const SHEET_BLUE = "#2f7fd6";

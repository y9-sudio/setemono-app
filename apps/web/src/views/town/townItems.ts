import { Rng } from "@toki/engine";
import type { Item } from "./Instances";
import {
  BUILDING_PALETTES,
  FIGURE_COLORS,
  INFLUENCE_PALETTE,
  SHEET_BLUE,
  UNKNOWN_ROOF,
} from "./townColors";
import { BLOCK_DEPTH, BLOCK_WIDTH, LOT, TOWN_DEPTH, TOWN_LAYOUT, TOWN_WIDTH } from "./townLayout";
import type { TownModel } from "./townModel";

/** 模型の街（townModel）を、箱・屋根・人などの部品の置き方に直す。形と大きさは飾りの決まり。 */

const FLOOR = 0.24;
const GROUND = 0.06;

export interface TownItems {
  readonly boxes: readonly Item[];
  readonly roofs: readonly Item[];
  readonly flats: readonly Item[];
  readonly figures: readonly Item[];
}

function pick(list: readonly string[], value: number): string {
  return list[Math.min(list.length - 1, Math.floor(value * list.length))] ?? "#ffffff";
}

export function townItems(town: TownModel, sidewalk: string): TownItems {
  const boxes: Item[] = [];
  const roofs: Item[] = [];
  const flats: Item[] = [];

  for (const block of TOWN_LAYOUT.blocks) {
    flats.push({
      position: [block.x, 0, block.z],
      scale: [BLOCK_WIDTH + 0.16, GROUND, BLOCK_DEPTH + 0.16],
      color: sidewalk,
    });
    flats.push({
      position: [block.x, GROUND, block.z],
      scale: [BLOCK_WIDTH - 0.12, 0.015, BLOCK_DEPTH - 0.12],
      color: "#b9cf95",
    });
  }
  const y = GROUND + 0.015;

  for (const home of town.homes) {
    const { x, z, flip, variation } = home.slot;
    const front = flip === 0 ? 1 : -1;
    const palette = home.added ? INFLUENCE_PALETTE : BUILDING_PALETTES[town.homesLook];
    const wall = pick(palette.walls, variation);
    const roof =
      home.damage !== null
        ? SHEET_BLUE
        : home.type === "unknown" && town.homesLook === "fact" && !home.added
          ? UNKNOWN_ROOF
          : pick(palette.roofs, (variation * 7) % 1);
    if (home.floors === 1) {
      const long = home.type === "row";
      const width = long ? LOT * 0.98 : 0.62 + variation * 0.12;
      const depth = long ? 0.5 : 0.6;
      const height = long ? 0.26 : 0.36;
      boxes.push({ position: [x, y, z], scale: [width, height, depth], color: wall });
      boxes.push({
        position: [x + width * 0.18, y + 0.02, z + front * (depth / 2)],
        scale: [0.1, 0.17, 0.02],
        color: palette.windows,
      });
      roofs.push({
        position: [x, y + height, z],
        scale: [width + 0.12, long ? 0.18 : 0.28, depth + 0.14],
        color: roof,
      });
    } else {
      const width = home.floors >= 8 ? 0.72 : 0.92;
      const depth = home.floors >= 8 ? 0.62 : 0.56;
      for (let floor = 0; floor < home.floors; floor += 1) {
        boxes.push({
          position: [x, y + floor * FLOOR, z],
          scale: [width - 0.05, FLOOR * 0.62, depth - 0.05],
          color: palette.windows,
        });
        boxes.push({
          position: [x, y + floor * FLOOR + FLOOR * 0.62, z],
          scale: [width, FLOOR * 0.38, depth],
          color: wall,
        });
      }
      boxes.push({
        position: [x, y + home.floors * FLOOR, z],
        scale: [width * 0.4, 0.1, depth * 0.4],
        color: home.damage !== null ? SHEET_BLUE : wall,
      });
    }
  }
  for (const lot of town.vacantLots) {
    flats.push({
      position: [lot.x, y, lot.z],
      scale: [LOT * 0.78, 0.02, LOT * 0.7],
      color: "#a58a63",
    });
  }
  for (const lot of town.destroyedLots) {
    flats.push({
      position: [lot.x, y, lot.z],
      scale: [LOT * 0.78, 0.02, LOT * 0.7],
      color: "#a58a63",
    });
    flats.push({
      position: [lot.x, y + 0.02, lot.z],
      scale: [LOT * 0.55, 0.05, LOT * 0.45],
      color: SHEET_BLUE,
    });
  }

  // 商店街：平たい屋根と、道の側に張り出した日よけ
  TOWN_LAYOUT.shops.slice(0, town.shops).forEach((lot, index) => {
    const added = index >= town.shops - town.addedShops;
    const shopPalette = added ? INFLUENCE_PALETTE : BUILDING_PALETTES[town.shopsLook];
    const front = lot.flip === 0 ? 1 : -1;
    boxes.push({
      position: [lot.x, y, lot.z],
      scale: [0.96, 0.52, 0.72],
      color: pick(shopPalette.walls, (index * 0.37) % 1),
    });
    boxes.push({
      position: [lot.x, y + 0.02, lot.z + front * 0.36],
      scale: [0.74, 0.24, 0.02],
      color: shopPalette.windows,
    });
    boxes.push({
      position: [lot.x, y + 0.3, lot.z + front * 0.45],
      scale: [0.96, 0.05, 0.22],
      color: pick(
        town.shopsLook === "fact" && !added
          ? ["#e2574c", "#f0a830", "#3c9d74", "#3d7ec2"]
          : shopPalette.roofs,
        (index * 0.61) % 1,
      ),
    });
  });

  // 市役所
  const hallPalette = BUILDING_PALETTES[town.hallLook];
  const { hall } = TOWN_LAYOUT;
  for (let floor = 0; floor < town.hallFloors; floor += 1) {
    boxes.push({
      position: [hall.x, y + floor * 0.3, hall.z],
      scale: [2.1, 0.17, 1.1],
      color: hallPalette.windows,
    });
    boxes.push({
      position: [hall.x, y + floor * 0.3 + 0.17, hall.z],
      scale: [2.2, 0.13, 1.2],
      color: town.hallLook === "fact" ? "#f1ede2" : pick(hallPalette.walls, 0),
    });
  }

  const figures = town.figures.map((age, index): Item => {
    const spot = TOWN_LAYOUT.people[index];
    if (spot === undefined) throw new Error("人を置く場所が足りません");
    const size = age === "child" ? 0.7 : 1;
    return {
      position: [spot.x, 0, spot.z],
      scale: [size, size, size],
      color: FIGURE_COLORS[age],
    };
  });
  return { boxes, roofs, flats, figures };
}

export interface Scenery {
  readonly trees: readonly Item[];
  readonly trunks: readonly Item[];
  readonly hills: readonly Item[];
}

export const BOARD = {
  width: TOWN_WIDTH + 7,
  depth: TOWN_DEPTH + 9,
  /** 山を置く奥の側に広げる */
  centerZ: -3,
} as const;

/** 飾りの山と木（統計ではない。いつも同じ形）。 */
function buildScenery(): Scenery {
  const rng = Rng.forStream(28214, "town-scenery");
  const trees: Item[] = [];
  const trunks: Item[] = [];
  const hills: Item[] = [];
  const back = -TOWN_DEPTH / 2;
  const plant = (x: number, y: number, z: number, size: number) => {
    trunks.push({ position: [x, y, z], scale: [0.07, 0.16 * size, 0.07], color: "#7b5b3e" });
    trees.push({
      position: [x, y + 0.12 * size, z],
      scale: [0.34 * size, 0.62 * size, 0.34 * size],
      color: pick(["#4f8a4b", "#5f9a52", "#3f7a48", "#77a95a"], rng.nextFloat()),
    });
  };
  for (let i = 0; i < 9; i += 1) {
    const x = (i / 8 - 0.5) * (BOARD.width - 7);
    const width = 3.2 + rng.nextFloat() * 1.8;
    const height = 1.6 + rng.nextFloat() * 1.9;
    const z = back - 3 - rng.nextFloat() * 0.6;
    hills.push({
      position: [x, 0, z],
      scale: [width, height, 2.3],
      color: pick(["#7ea865", "#8bb26d", "#719c5f"], rng.nextFloat()),
    });
    for (let k = 0; k < 10; k += 1) {
      const angle = rng.nextFloat() * Math.PI * 2;
      const radius = rng.nextFloat() * 0.8;
      const up = Math.sqrt(1 - radius * radius) * height;
      plant(
        x + Math.cos(angle) * radius * width,
        up - 0.06,
        z + Math.sin(angle) * radius * 2.3,
        0.9 + rng.nextFloat() * 0.5,
      );
    }
  }
  for (let i = 0; i < 46; i += 1) {
    const x = (rng.nextFloat() - 0.5) * (TOWN_WIDTH + 1);
    plant(x, 0, TOWN_DEPTH / 2 + 0.25 + rng.nextFloat() * 0.9, 0.8 + rng.nextFloat() * 0.5);
  }
  return { trees, trunks, hills };
}

export const SCENERY: Scenery = buildScenery();

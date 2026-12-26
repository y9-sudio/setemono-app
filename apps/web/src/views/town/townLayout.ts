import { Rng } from "@toki/engine";

/**
 * 模型の街の区画（どこに何を置けるか）。統計ではなく飾りの決まりで、いつも同じ形になる
 * （固定のシードから作る。ゲームのシードには左右されない）。長さの単位は模型の中の1。
 */

const LAYOUT_SEED = 28214;
/** 1区画（住まい1つ分）の幅 */
export const LOT = 1.15;
const ROAD = 0.9;
const BLOCK_COLUMNS = 7;
/** 奇数にして、真ん中の列を商店街と市役所にする */
const BLOCK_ROWS = 11;
const LOTS_X = 4;
const LOTS_Z = 2;
export const BLOCK_WIDTH = LOTS_X * LOT;
export const BLOCK_DEPTH = LOTS_Z * LOT;
const PITCH_X = BLOCK_WIDTH + ROAD;
const PITCH_Z = BLOCK_DEPTH + ROAD;
const MIDDLE_ROW = (BLOCK_ROWS - 1) / 2;
const MIDDLE_COLUMN = (BLOCK_COLUMNS - 1) / 2;

export const TOWN_WIDTH = BLOCK_COLUMNS * PITCH_X + ROAD;
export const TOWN_DEPTH = BLOCK_ROWS * PITCH_Z + ROAD;

export interface Spot {
  readonly x: number;
  readonly z: number;
  /** 向き（0か1。1なら裏向き：道のある側を向く） */
  readonly flip: 0 | 1;
}

export interface HomeSlot extends Spot {
  /** 高い建物を中心に寄せるための順位（小さいほど先に高い建物を置く） */
  readonly heightRank: number;
  /** 見た目のばらつき・震災の印を選ぶための 0〜1 の値 */
  readonly variation: number;
}

export interface TownLayout {
  readonly blocks: readonly Spot[];
  readonly homes: readonly HomeSlot[];
  readonly shops: readonly Spot[];
  readonly hall: Spot;
  readonly protagonistHome: Spot;
  readonly people: readonly Spot[];
}

function blockCenter(column: number, row: number): Spot {
  return { x: (column - MIDDLE_COLUMN) * PITCH_X, z: (row - MIDDLE_ROW) * PITCH_Z, flip: 0 };
}

function lotsOf(block: Spot): Spot[] {
  const lots: Spot[] = [];
  for (let i = 0; i < LOTS_X; i += 1) {
    for (let j = 0; j < LOTS_Z; j += 1) {
      lots.push({
        x: block.x + (i - (LOTS_X - 1) / 2) * LOT,
        z: block.z + (j - (LOTS_Z - 1) / 2) * LOT,
        flip: j === 0 ? 1 : 0,
      });
    }
  }
  return lots;
}

function distance(spot: Spot): number {
  return Math.hypot(spot.x / TOWN_WIDTH, spot.z / TOWN_DEPTH) * 2;
}

function byRank<T extends Spot>(spots: readonly (T & { readonly rank: number })[]): T[] {
  return spots.toSorted((a, b) => a.rank - b.rank);
}

function buildLayout(): TownLayout {
  const rng = Rng.forStream(LAYOUT_SEED, "town-layout");
  const blocks: Spot[] = [];
  const homeLots: Spot[] = [];
  const shopLots: Spot[] = [];
  const hall = blockCenter(MIDDLE_COLUMN, MIDDLE_ROW);
  for (let row = 0; row < BLOCK_ROWS; row += 1) {
    for (let column = 0; column < BLOCK_COLUMNS; column += 1) {
      const block = blockCenter(column, row);
      blocks.push(block);
      if (row !== MIDDLE_ROW) homeLots.push(...lotsOf(block));
      else if (column !== MIDDLE_COLUMN) shopLots.push(...lotsOf(block));
    }
  }
  // 主人公の家：商店街のすぐ手前の、右寄りの角の区画
  const nearBlock = blockCenter(MIDDLE_COLUMN + 1, MIDDLE_ROW + 1);
  const protagonistHome = lotsOf(nearBlock).find((lot) => lot.flip === 0 && lot.x > nearBlock.x);
  if (protagonistHome === undefined) throw new Error("主人公の家の区画がありません");

  const homes = byRank(
    homeLots
      .filter((lot) => lot.x !== protagonistHome.x || lot.z !== protagonistHome.z)
      .map((lot) => ({
        ...lot,
        rank: distance(lot) + rng.nextFloat() * 0.18,
        heightRank: distance(lot) + rng.nextFloat() * 0.5,
        variation: rng.nextFloat(),
      })),
  );
  const shops = byRank(shopLots.map((lot) => ({ ...lot, rank: distance(lot) })));

  // 人：区画の前の道の上。中心に近いところから立てる
  const people = byRank(
    Array.from({ length: 320 }, () => {
      const block = blocks[rng.nextInt(0, blocks.length)];
      if (block === undefined) throw new Error("区画がありません");
      const flip = rng.nextInt(0, 2) === 0 ? 0 : 1;
      const side = BLOCK_DEPTH / 2 + 0.12 + rng.nextFloat() * (ROAD - 0.24);
      const spot: Spot = {
        x: block.x + (rng.nextFloat() - 0.5) * BLOCK_WIDTH,
        z: block.z + (flip === 0 ? side : -side),
        flip,
      };
      return { ...spot, rank: distance(spot) + rng.nextFloat() * 0.3 };
    }),
  );
  return { blocks, homes, shops, hall, protagonistHome, people };
}

export const TOWN_LAYOUT: TownLayout = buildLayout();

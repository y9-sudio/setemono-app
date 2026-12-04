/**
 * シード値つきの擬似乱数（CLAUDE.md ルール3）。
 *
 * - 生成器は sfc32（32ビット整数演算だけで動き、実行環境によって結果が変わらない）。
 * - 乱数は「シード × 年 × 用途」ごとに別の系列（ストリーム）を作って使う。
 *   ある用途で乱数を引く回数が変わっても、ほかの用途の乱数はずれない。
 *   これにより「もしも」の分岐比較で、選択を変えた影響だけを比べられる。
 *
 * 注意：ここのアルゴリズムを変えると、既存のセーブデータの再現結果が変わる。
 */

/** 32ビット符号なし整数の最大値 + 1 */
const UINT32_RANGE = 0x1_0000_0000;

/** 32ビット整数のハッシュの仕上げ（MurmurHash3 の fmix32）。 */
function fmix32(value: number): number {
  let h = value >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85eb_ca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2_ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** 文字列の32ビットハッシュ（FNV-1a）。UTF-16 のコード単位ごとに処理する。 */
function hashString(text: string): number {
  let h = 0x811c_9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x0100_0193);
  }
  return h >>> 0;
}

function assertUint32(value: number, name: string): void {
  if (!Number.isInteger(value) || value < 0 || value >= UINT32_RANGE) {
    throw new RangeError(`${name} は 0〜4294967295 の整数にしてください: ${value}`);
  }
}

/**
 * 親シードと用途のラベル列から、子のシードを決定論的に作る。
 * 例：deriveSeed(seed, 1995, "life-event", "marriage")
 */
export function deriveSeed(seed: number, ...path: readonly (string | number)[]): number {
  assertUint32(seed, "seed");
  let h = fmix32(seed ^ 0x9e37_79b9);
  for (const part of path) {
    // 型の違う同じ表記（1995 と "1995"）を区別するため、型名もハッシュに含める
    const label = `${typeof part}:${String(part)}`;
    h = fmix32((h ^ hashString(label)) + 0x9e37_79b9);
  }
  return h;
}

/** 乱数生成器の内部状態（保存・復元用）。 */
export interface RngState {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
}

/** sfc32 の初期状態を作るための splitmix32。 */
function splitmix32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x9e37_79b9) >>> 0;
    let t = state ^ (state >>> 16);
    t = Math.imul(t, 0x21f0_aaad);
    t ^= t >>> 15;
    t = Math.imul(t, 0x735a_2d97);
    t ^= t >>> 15;
    return t >>> 0;
  };
}

export class Rng {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  private constructor(state: RngState) {
    this.a = state.a >>> 0;
    this.b = state.b >>> 0;
    this.c = state.c >>> 0;
    this.d = state.d >>> 0;
  }

  /** シードから生成器を作る。 */
  static fromSeed(seed: number): Rng {
    assertUint32(seed, "seed");
    const next = splitmix32(seed);
    const rng = new Rng({ a: next(), b: next(), c: next(), d: next() });
    // 初期状態の偏りを消すために最初の出力を捨てる
    for (let i = 0; i < 12; i += 1) rng.nextUint32();
    return rng;
  }

  /** 保存しておいた状態から生成器を復元する。 */
  static fromState(state: RngState): Rng {
    for (const key of ["a", "b", "c", "d"] as const) assertUint32(state[key], `state.${key}`);
    return new Rng(state);
  }

  /** 親シードと用途から、独立した系列の生成器を作る（deriveSeed + fromSeed）。 */
  static forStream(seed: number, ...path: readonly (string | number)[]): Rng {
    return Rng.fromSeed(deriveSeed(seed, ...path));
  }

  /** 現在の内部状態（32ビット符号なし整数として返す）。 */
  getState(): RngState {
    return { a: this.a >>> 0, b: this.b >>> 0, c: this.c >>> 0, d: this.d >>> 0 };
  }

  /** 0〜2^32-1 の整数。 */
  nextUint32(): number {
    // sfc32
    const t = (((this.a + this.b) | 0) + this.d) | 0;
    this.d = (this.d + 1) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = (this.c << 21) | (this.c >>> 11);
    this.c = (this.c + t) | 0;
    return t >>> 0;
  }

  /** [0, 1) の実数。 */
  nextFloat(): number {
    return this.nextUint32() / UINT32_RANGE;
  }

  /** [min, max) の整数。偏りが出ないよう、端数の範囲に当たったら引き直す。 */
  nextInt(min: number, max: number): number {
    if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || max <= min) {
      throw new RangeError(`nextInt の範囲が正しくありません: [${min}, ${max})`);
    }
    const span = max - min;
    if (span > UINT32_RANGE) throw new RangeError("nextInt の範囲は 2^32 以下にしてください");
    const limit = UINT32_RANGE - (UINT32_RANGE % span);
    let value = this.nextUint32();
    while (value >= limit) value = this.nextUint32();
    return min + (value % span);
  }

  /** 確率 p で true。p は 0〜1。 */
  chance(probability: number): boolean {
    if (!(probability >= 0 && probability <= 1)) {
      throw new RangeError(`確率は 0〜1 にしてください: ${probability}`);
    }
    return this.nextFloat() < probability;
  }

  /** 配列から1つ選ぶ。 */
  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new RangeError("空の配列からは選べません");
    return items[this.nextInt(0, items.length)] as T;
  }
}

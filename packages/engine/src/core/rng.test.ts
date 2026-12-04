import { describe, expect, it } from "vitest";
import { deriveSeed, Rng } from "./rng";

function draw(rng: Rng, count: number): number[] {
  return Array.from({ length: count }, () => rng.nextUint32());
}

describe("Rng", () => {
  it("同じシードなら同じ系列になる", () => {
    expect(draw(Rng.fromSeed(12345), 100)).toStrictEqual(draw(Rng.fromSeed(12345), 100));
  });

  it("シードが違えば系列も違う", () => {
    expect(draw(Rng.fromSeed(1), 10)).not.toStrictEqual(draw(Rng.fromSeed(2), 10));
  });

  it("系列の先頭の値を固定する（変わったら既存のセーブデータが再現できなくなる）", () => {
    // この期待値は、アルゴリズムを意図せず変えたことに気づくための記録。
    // 意図して変える場合は ENGINE_VERSION を上げ、ここも更新する。
    expect(draw(Rng.fromSeed(0), 3)).toStrictEqual(GOLDEN_SEED_0);
    expect(deriveSeed(0, 1995, "life-event", "test")).toBe(GOLDEN_DERIVED);
  });

  it("sfc32 の出力が、広く使われている JS 実装（bryc/code の PRNGs）と一致する", () => {
    const rng = Rng.fromState({ a: 0x9e37_79b9, b: 0x243f_6a88, c: 0xb7e1_5162, d: 0xdead_beef });
    expect(draw(rng, 8)).toStrictEqual(SFC32_REFERENCE_OUTPUT);
  });

  it("状態を保存して復元すると、続きから同じ系列になる", () => {
    const original = Rng.fromSeed(777);
    draw(original, 5);
    const restored = Rng.fromState(original.getState());
    expect(draw(restored, 20)).toStrictEqual(draw(original, 20));
  });

  it("nextFloat は [0, 1)、nextInt は [min, max) に収まる", () => {
    const rng = Rng.fromSeed(99);
    for (let i = 0; i < 10_000; i += 1) {
      const f = rng.nextFloat();
      expect(f >= 0 && f < 1).toBe(true);
      const n = rng.nextInt(-3, 4);
      expect(Number.isInteger(n) && n >= -3 && n < 4).toBe(true);
    }
  });

  it("nextInt の出目に大きな偏りがない", () => {
    const rng = Rng.fromSeed(2024);
    const counts = new Array<number>(6).fill(0);
    const trials = 60_000;
    for (let i = 0; i < trials; i += 1) {
      const face = rng.nextInt(0, 6);
      counts[face] = (counts[face] ?? 0) + 1;
    }
    for (const count of counts) expect(Math.abs(count - trials / 6)).toBeLessThan(trials * 0.01);
  });

  it("chance(0) は必ず false、chance(1) は必ず true。範囲外は例外", () => {
    const rng = Rng.fromSeed(5);
    for (let i = 0; i < 1000; i += 1) {
      expect(rng.chance(0)).toBe(false);
      expect(rng.chance(1)).toBe(true);
    }
    expect(() => rng.chance(1.01)).toThrow(RangeError);
    expect(() => rng.chance(Number.NaN)).toThrow(RangeError);
  });

  it("不正なシード・範囲は例外にする", () => {
    expect(() => Rng.fromSeed(-1)).toThrow(RangeError);
    expect(() => Rng.fromSeed(2 ** 32)).toThrow(RangeError);
    expect(() => Rng.fromSeed(0.5)).toThrow(RangeError);
    expect(() => Rng.fromSeed(1).nextInt(3, 3)).toThrow(RangeError);
    expect(() => Rng.fromSeed(1).pick([])).toThrow(RangeError);
  });
});

describe("deriveSeed / forStream", () => {
  it("同じ親シード・同じ用途なら同じ子シードになる", () => {
    expect(deriveSeed(42, 1995, "life-event", "a")).toBe(deriveSeed(42, 1995, "life-event", "a"));
  });

  it("用途・年・型が違えば子シードも違う", () => {
    const seeds = new Set([
      deriveSeed(42, 1995, "life-event", "a"),
      deriveSeed(42, 1995, "life-event", "b"),
      deriveSeed(42, 1996, "life-event", "a"),
      deriveSeed(42, "1995", "life-event", "a"),
      deriveSeed(42, 1995, "life-eventa"),
      deriveSeed(43, 1995, "life-event", "a"),
    ]);
    expect(seeds.size).toBe(6);
  });

  it("ある用途で乱数を多く引いても、別の用途の系列は変わらない", () => {
    const before = draw(Rng.forStream(42, 1995, "b"), 5);
    const a = Rng.forStream(42, 1995, "a");
    draw(a, 1000);
    expect(draw(Rng.forStream(42, 1995, "b"), 5)).toStrictEqual(before);
  });
});

// 固定値（上の「系列の先頭の値を固定する」テストで使う）
const GOLDEN_SEED_0 = [548183886, 1097162541, 2219297441];
const GOLDEN_DERIVED = 1811029089;

// 参照実装（function sfc32(a, b, c, d) { ... }）に同じ初期状態を与えたときの出力
const SFC32_REFERENCE_OUTPUT = [
  2703532848, 2043089055, 2396455607, 2786637307, 2270195708, 2036165124, 3725809717, 625131401,
];

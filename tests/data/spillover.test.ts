/**
 * 波及ルールの検証テスト（P2）。data/spillover/ のルールは scripts/build_spillover.py が作る（手で編集しない）。
 * 遅れの推定そのもののテストは scripts/tests/test_spillover.py にある。
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { SourceRegistrySchema, SpilloverRuleSchema, findUnknownSourceIds } from "@toki/schema";
import { describe, expect, it } from "vitest";
import { DATA, ROOT, loadCountryIndicators, spilloverFiles } from "../support/load-data";

const registry = SourceRegistrySchema.parse(
  JSON.parse(readFileSync(path.join(DATA, "sources.json"), "utf-8")) as unknown,
);
const indicatorIds = new Set(loadCountryIndicators().map((series) => series.id));
const files = spilloverFiles();
const rules = files.map((file) =>
  SpilloverRuleSchema.parse(JSON.parse(readFileSync(file, "utf-8")) as unknown),
);
const report = readFileSync(path.join(DATA, "spillover", "VERIFICATION.md"), "utf-8");

describe("波及ルール（data/spillover/*.json）", () => {
  it.each(files.map((file, i) => [path.relative(ROOT, file), i] as const))(
    "%s はスキーマを通り、ファイル名と ID が合っている",
    (_label, i) => {
      const rule = rules[i];
      expect(rule).toBeDefined();
      expect(path.basename(files[i] ?? "", ".json")).toBe(rule?.id);
    },
  );

  it("影響する指標が日本のデータにある", () => {
    for (const rule of rules) {
      for (const target of rule.affects) {
        expect(target.indicator.startsWith("jp."), rule.id).toBe(true);
        expect(indicatorIds.has(target.indicator), rule.id).toBe(true);
      }
    }
  });

  it("すべてのルールに根拠があり、出典IDが台帳にある（ルール1）", () => {
    for (const rule of rules) {
      expect(rule.evidence.length, rule.id).toBeGreaterThan(0);
    }
    expect(
      findUnknownSourceIds(
        registry,
        rules.flatMap((rule) => rule.evidence),
      ),
    ).toStrictEqual([]);
  });

  it("検証結果の一覧（VERIFICATION.md）にすべてのルールと判定が載っている", () => {
    for (const rule of rules) {
      const row = report.split("\n").find((line) => line.startsWith(`| \`${rule.id}\` |`));
      expect(row, rule.id).toBeDefined();
      expect(row?.trim().endsWith(rule.verified ? "| 有効 |" : "|"), rule.id).toBe(true);
      if (!rule.verified) expect(row, rule.id).toContain("無効：");
    }
  });
});

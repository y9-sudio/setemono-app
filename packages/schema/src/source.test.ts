import { describe, expect, it } from "vitest";
import { SourceRegistrySchema, findUnknownSourceIds } from "./source";
import { testSourceRecord, testSourceRef, testSourceRegistry } from "./test-fixtures";

function issuePaths(value: unknown): string[] {
  const result = SourceRegistrySchema.safeParse(value);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
}

describe("SourceRegistrySchema（出典台帳、P1 の決定2）", () => {
  it("正しい台帳は通る", () => {
    expect(SourceRegistrySchema.safeParse(testSourceRegistry()).success).toBe(true);
  });

  it("出典IDが重複すると弾かれる", () => {
    const registry = testSourceRegistry([testSourceRecord(), testSourceRecord()]);
    expect(issuePaths(registry)).toContain("sources.1");
  });

  it("表示義務があるのにクレジットの文面がない出典は弾かれる（ルール7）", () => {
    const base = testSourceRecord();
    const { attribution: _omitted, ...license } = base.license;
    const registry = testSourceRegistry([{ ...base, license }]);
    expect(issuePaths(registry)).toContain("sources.0.license.attribution");
  });

  it("取得スクリプトは scripts/ 以下のパスだけを受け付ける", () => {
    const base = testSourceRecord();
    const registry = testSourceRegistry([
      { ...base, retrieval: { ...base.retrieval, script: "/usr/local/bin/fetch" } },
    ]);
    expect(issuePaths(registry)).toContain("sources.0.retrieval.script");
  });

  it("規約の確認状況と再配布の可否は決められた値だけを受け付ける", () => {
    const base = testSourceRecord();
    const registry = testSourceRegistry([
      {
        ...base,
        license: { ...base.license, status: "ok" as never, redistribution: "yes" as never },
      },
    ]);
    const paths = issuePaths(registry);
    expect(paths).toContain("sources.0.license.status");
    expect(paths).toContain("sources.0.license.redistribution");
  });
});

describe("findUnknownSourceIds", () => {
  it("台帳にない出典IDだけを、重複なく並べて返す", () => {
    const refs = [
      testSourceRef(),
      testSourceRef({ sourceId: "missing-b" }),
      testSourceRef({ sourceId: "missing-a" }),
      testSourceRef({ sourceId: "missing-b" }),
    ];
    expect(findUnknownSourceIds(testSourceRegistry(), refs)).toStrictEqual([
      "missing-a",
      "missing-b",
    ]);
  });
});

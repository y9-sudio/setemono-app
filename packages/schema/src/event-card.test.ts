import { describe, expect, it } from "vitest";
import { EventCardSchema } from "./event-card";
import { testEventCard, testSourceRef } from "./test-fixtures";

function issuePaths(value: unknown): string[] {
  const result = EventCardSchema.safeParse(value);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
}

describe("EventCardSchema", () => {
  it("出典つきの fact カードは通る", () => {
    expect(EventCardSchema.safeParse(testEventCard()).success).toBe(true);
  });

  it("分類（topics）は、決めた言葉だけを、重ならないように付ける（P22）", () => {
    expect(issuePaths(testEventCard({ topics: ["industry"] }))).toStrictEqual([]);
    expect(issuePaths(testEventCard({ topics: ["industry", "industry"] })).join()).toContain(
      "topics",
    );
    expect(issuePaths(testEventCard({ topics: [] }))).toContain("topics");
    expect(issuePaths({ ...testEventCard(), topics: ["unknown"] })).toContain("topics.0");
  });

  it("出典のない fact カードは弾かれる（ルール1）", () => {
    const result = EventCardSchema.safeParse(testEventCard({ sources: [] }));
    expect(result.success).toBe(false);
    expect(result.error?.issues).toContainEqual(
      expect.objectContaining({
        path: ["sources"],
        message: expect.stringContaining("出典が1件以上必要") as unknown,
      }),
    );
  });

  it("出典のない fact カードは status が todo でも弾かれる", () => {
    expect(issuePaths(testEventCard({ sources: [], status: "todo" }))).toContain("sources");
  });

  it("sources が欠けている fact カードは弾かれる", () => {
    const { sources: _omitted, ...withoutSources } = testEventCard();
    expect(EventCardSchema.safeParse(withoutSources).success).toBe(false);
  });

  it("出典参照の必須項目（出典ID・取得日）が欠けていると弾かれる", () => {
    const { sourceId: _sourceId, ...noId } = testSourceRef();
    const { accessedOn: _accessedOn, ...noDate } = testSourceRef();
    expect(issuePaths(testEventCard({ sources: [noId as never] }))).toContain("sources.0.sourceId");
    expect(issuePaths(testEventCard({ sources: [noDate as never] }))).toContain(
      "sources.0.accessedOn",
    );
  });

  it("出典は台帳の ID で指す。URL などを直接書くと弾かれる", () => {
    const inline = { ...testSourceRef(), url: "https://example.org/data" };
    expect(issuePaths(testEventCard({ sources: [inline as never] }))).toContain("sources.0");
  });

  it("projection のカードも出典が必須（P1 の決定1）", () => {
    expect(issuePaths(testEventCard({ kind: "projection", sources: [] }))).toContain("sources");
  });

  it("extrapolation / scenario / counterfactual は出典なしでも通る", () => {
    for (const kind of ["extrapolation", "scenario", "counterfactual"] as const) {
      expect(EventCardSchema.safeParse(testEventCard({ kind, sources: [] })).success).toBe(true);
    }
  });

  it("日付は年だけ・年月・年月日を受け付け、実在しない日付は弾く", () => {
    for (const date of ["1995", "1995-01", "1995-01-17", "2000-02-29"]) {
      expect(EventCardSchema.safeParse(testEventCard({ date })).success).toBe(true);
    }
    for (const date of ["1995-02-30", "1900-02-29", "1995-13", "95", "1995/01/17"]) {
      expect(issuePaths(testEventCard({ date }))).toContain("date");
    }
  });

  it("層と場所コードが食い違うと弾かれる", () => {
    expect(issuePaths(testEventCard({ layer: "country", place: "JP-28214" }))).toContain("place");
    expect(issuePaths(testEventCard({ layer: "world", place: "JP" }))).toContain("place");
    expect(
      EventCardSchema.safeParse(testEventCard({ layer: "world", place: "WORLD" })).success,
    ).toBe(true);
  });

  it("定義にないキーは弾く（データの書き間違いを見逃さない）", () => {
    expect(EventCardSchema.safeParse({ ...testEventCard(), sorce: [] }).success).toBe(false);
  });

  it("選択肢のIDが重複すると弾かれる", () => {
    const card = testEventCard({
      choices: {
        prompt: "どうする？",
        options: [
          { id: "stay", label: "残る" },
          { id: "stay", label: "残る（重複）" },
        ],
      },
    });
    expect(issuePaths(card)).toContain("choices.options.1");
  });
});

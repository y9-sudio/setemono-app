import type { z } from "zod";

/** 値の重複を検出して、重複した位置ごとに検証エラーを積む。 */
export function addDuplicateIssues(
  values: readonly string[],
  basePath: readonly (string | number)[],
  message: string,
  ctx: z.RefinementCtx,
): void {
  const seen = new Set<string>();
  values.forEach((value, index) => {
    if (seen.has(value)) {
      ctx.addIssue({ code: "custom", path: [...basePath, index], message: `${message}: ${value}` });
    }
    seen.add(value);
  });
}

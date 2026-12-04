import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("エンジンと接続して、ベースラインのターン数を表示する", () => {
    const html = renderToString(<App />);
    expect(html).toContain("時の街（仮称）");
    expect(html).toContain("1960<!-- -->〜<!-- -->2060");
    expect(html).toContain("101");
  });
});

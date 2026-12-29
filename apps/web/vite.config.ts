import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** 市区町ごとの指標・将来推計・影響の上限を、市区町1つにつき1つのファイルにまとめる（P16）。 */
function regionChunk(id: string): string | null {
  const match =
    /\/data\/regions\/([^/]+)\/(?:indicators\/|projections\/|influence_limits\.json)/.exec(
      id.replaceAll("\\", "/"),
    );
  return match?.[1] === undefined ? null : `region-${match[1]}`;
}

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: regionChunk }] } } },
  },
});

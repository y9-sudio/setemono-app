import { ENGINE_VERSION } from "@toki/engine";
import { useMemo } from "react";
import { runBaseline } from "./baseline";

export function App() {
  const records = useMemo(() => runBaseline(), []);
  const first = records[0]?.year;
  const last = records.at(-1)?.year;

  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: "2rem", lineHeight: 1.7 }}>
      <h1>時の街（仮称）</h1>
      <p>開発中（P0：土台）。画面は P6 で作ります。</p>
      <p>
        エンジン接続確認：何もしないベースラインを {first}〜{last} 年の {records.length}{" "}
        ターン実行しました（エンジン版 {ENGINE_VERSION}）。
      </p>
    </main>
  );
}

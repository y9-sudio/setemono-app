/** 金額を「1,234,567円」の形にする。 */
export function yen(value: number): string {
  return `${Math.round(value).toLocaleString("ja-JP")}円`;
}

/** 指標の値を単位つきで出す（1000以上は整数、10以上は小数1桁、それ未満は2桁）。1兆以上は「兆」でまとめる。 */
export function formatIndicator(value: number, unit: string): string {
  const abs = Math.abs(value);
  if (abs >= 1e12) return `${formatIndicator(value / 1e12, "").trim()}兆${unit}`;
  const digits = abs >= 1000 ? 0 : abs >= 10 ? 1 : 2;
  const rounded = value.toLocaleString("ja-JP", { maximumFractionDigits: digits });
  const text = rounded === "-0" ? "0" : rounded;
  return unit === "%" ? `${text}%` : `${text} ${unit}`;
}

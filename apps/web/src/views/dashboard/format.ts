/** 金額を「1,234,567円」の形にする。 */
export function yen(value: number): string {
  return `${Math.round(value).toLocaleString("ja-JP")}円`;
}

/** 指標の値を単位つきで出す（1000以上は整数、10以上は小数1桁、それ未満は2桁）。 */
export function formatIndicator(value: number, unit: string): string {
  const abs = Math.abs(value);
  const digits = abs >= 1000 ? 0 : abs >= 10 ? 1 : 2;
  const text = value.toLocaleString("ja-JP", { maximumFractionDigits: digits });
  return unit === "%" ? `${text}%` : `${text} ${unit}`;
}

/** 金額を「1,234,567円」の形にする。 */
export function yen(value: number): string {
  return `${Math.round(value).toLocaleString("ja-JP")}円`;
}

/** Opens any UPI app with payee and amount filled in. Mirrors backend/src/common/upi.ts. */
export function upiLink({ vpa, name, amount, note }: { vpa: string; name: string; amount: number; note: string }): string {
  const params: [string, string][] = [["pa", vpa], ["pn", name], ["am", amount.toFixed(2)], ["cu", "INR"], ["tn", note]];
  return `upi://pay?${params.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&")}`;
}

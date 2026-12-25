/** upi:// deep link that opens any UPI app with payee and amount filled in. */
export function upiLink(input: {
  vpa: string;
  name: string;
  amount: number;
  note: string;
}): string {
  const q = [
    ['pa', input.vpa],
    ['pn', input.name],
    ['am', input.amount.toFixed(2)],
    ['cu', 'INR'],
    ['tn', input.note],
  ];
  return `upi://pay?${q.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`;
}

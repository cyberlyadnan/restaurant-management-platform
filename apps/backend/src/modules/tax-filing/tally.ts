import { round2 } from '../../common/money';

export interface DaySales {
  day: string; // yyyy-mm-dd
  bills: number;
  /** Money in, by where it went: Cash, UPI and so on. */
  received: { ledger: string; amount: number }[];
  /** Value before tax, by GST rate. */
  taxable: { rate: number; amount: number }[];
  cgst: number;
  sgst: number;
  tips: number;
}

const xml = (text: string) =>
  text.replace(
    /[<>&'"]/g,
    (c) =>
      ({
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        "'": '&apos;',
        '"': '&quot;',
      })[c]!,
  );

/** Tally wants every voucher to add up to zero: money in is negative, income and tax positive. */
export function voucherLines(sales: DaySales) {
  const lines = [
    ...sales.received.map((r) => ({ ledger: r.ledger, amount: -r.amount })),
    ...sales.taxable.map((t) => ({
      ledger: `Food Sales ${t.rate}%`,
      amount: t.amount,
    })),
    { ledger: 'Output CGST', amount: sales.cgst },
    { ledger: 'Output SGST', amount: sales.sgst },
    { ledger: 'Tips Payable', amount: sales.tips },
  ].filter((l) => l.amount !== 0);
  const gap = round2(-lines.reduce((sum, l) => sum + l.amount, 0));
  return gap === 0 ? lines : [...lines, { ledger: 'Round Off', amount: gap }];
}

/** One sales voucher a day, in the XML that Tally reads under Import > Vouchers. */
export function tallyXml(company: string, days: DaySales[]): string {
  const vouchers = days
    .map((d) => {
      const date = d.day.replace(/-/g, '');
      const lines = voucherLines(d)
        .map(
          (l) =>
            `<ALLLEDGERENTRIES.LIST><LEDGERNAME>${xml(l.ledger)}</LEDGERNAME><ISDEEMEDPOSITIVE>${l.amount < 0 ? 'Yes' : 'No'}</ISDEEMEDPOSITIVE><AMOUNT>${l.amount.toFixed(2)}</AMOUNT></ALLLEDGERENTRIES.LIST>`,
        )
        .join('');
      return `<TALLYMESSAGE xmlns:UDF="TallyUDF"><VOUCHER VCHTYPE="Sales" ACTION="Create"><DATE>${date}</DATE><VOUCHERTYPENAME>Sales</VOUCHERTYPENAME><VOUCHERNUMBER>RP-${date}</VOUCHERNUMBER><NARRATION>${d.bills} restaurant bills</NARRATION>${lines}</VOUCHER></TALLYMESSAGE>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE><HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER><BODY><IMPORTDATA><REQUESTDESC><REPORTNAME>Vouchers</REPORTNAME><STATICVARIABLES><SVCURRENTCOMPANY>${xml(company)}</SVCURRENTCOMPANY></STATICVARIABLES></REQUESTDESC><REQUESTDATA>
${vouchers}
</REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>
`;
}

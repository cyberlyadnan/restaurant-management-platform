import {
  center,
  CMD,
  rule,
  toPrinterText,
  wrap,
} from '../orders/escpos-receipt';

export interface KotTicket {
  station: string | null;
  ticketNumber: string;
  orderNumber: string;
  type: string;
  table: string | null;
  createdAt: string;
  notes: string | null;
  items: {
    name: string;
    quantity: number;
    note: string | null;
    modifiers: string[];
  }[];
}

// Read at arm's length by someone cooking: table and items are double size,
// and there are no prices.
export function buildKotEscPos(kot: KotTicket, width = 42): Buffer {
  const out: Buffer[] = [CMD.init, CMD.codepagePc437, CMD.alignLeft];
  const line = (s = '') => out.push(Buffer.from(`${s}\n`, 'latin1'));
  const big = (s: string) => {
    out.push(CMD.doubleOn);
    for (const l of wrap(s, Math.floor(width / 2))) line(l);
    out.push(CMD.doubleOff);
  };

  line(
    center(
      toPrinterText(`KOT${kot.station ? ` - ${kot.station}` : ''}`),
      width,
    ),
  );
  line(rule(width));
  big(kot.table ? `Table ${kot.table}` : kot.type.replace('_', ' '));
  line(toPrinterText(`Order ${kot.orderNumber}  Ticket ${kot.ticketNumber}`));
  line(toPrinterText(kot.createdAt));
  line(rule(width));
  for (const item of kot.items) {
    big(`${item.quantity} x ${item.name}`);
    for (const m of item.modifiers)
      for (const l of wrap(`+ ${m}`, width - 4)) line(`    ${l}`);
    if (item.note) {
      out.push(CMD.boldOn);
      for (const l of wrap(`NOTE: ${item.note}`, width - 4)) line(`    ${l}`);
      out.push(CMD.boldOff);
    }
  }
  if (kot.notes) {
    line(rule(width));
    for (const l of wrap(`Order note: ${kot.notes}`, width)) line(l);
  }
  out.push(CMD.feedAndCut);
  return Buffer.concat(out);
}

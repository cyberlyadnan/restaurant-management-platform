"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  /** Makes the column sortable. */
  sort?: (row: T) => number | string;
  align?: "right";
  className?: string;
  /** Hidden below this width, for detail a phone can do without. */
  from?: "sm" | "md" | "lg";
}

const PHONE = "(max-width: 39.99rem)";
const onPhone = (notify: () => void) => {
  const media = window.matchMedia(PHONE);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};
const useIsPhone = () => useSyncExternalStore(onPhone, () => window.matchMedia(PHONE).matches, () => false);

const FROM = { sm: "hidden sm:table-cell", md: "hidden md:table-cell", lg: "hidden lg:table-cell" };

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  initialSort,
  empty = "Nothing here yet.",
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  initialSort?: { key: string; desc: boolean };
  empty?: React.ReactNode;
}) {
  const [sort, setSort] = useState(initialSort);
  const sorted = useMemo(() => {
    const by = columns.find((c) => c.key === sort?.key)?.sort;
    if (!by || !sort) return rows;
    return [...rows].sort((a, b) => {
      const x = by(a);
      const y = by(b);
      const order = typeof x === "string" ? x.localeCompare(String(y)) : x - Number(y);
      return sort.desc ? -order : order;
    });
  }, [rows, columns, sort]);

  const phone = useIsPhone();
  const always = columns.filter((c) => !c.from);
  if (phone && rows.length > 0 && (always.length > 3 || columns.some((c) => !c.header))) {
    return <RowCards columns={columns} rows={sorted} rowKey={rowKey} onRowClick={onRowClick} />;
  }

  const cellClass = (column: Column<T>) =>
    cn(column.align === "right" && "text-right tabular-nums", column.from && FROM[column.from], "first:pl-5 last:pr-5", column.className);

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {columns.map((column) => {
            const active = sort?.key === column.key;
            return (
              <TableHead
                key={column.key}
                className={cellClass(column)}
                aria-sort={active ? (sort.desc ? "descending" : "ascending") : undefined}
              >
                {column.sort ? (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 hover:text-foreground"
                    onClick={() => setSort({ key: column.key, desc: active ? !sort.desc : true })}
                  >
                    {column.header}
                    {active && (sort.desc ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />)}
                  </button>
                ) : (
                  column.header
                )}
              </TableHead>
            );
          })}
        </TableRow>
      </TableHeader>
      <TableBody>
        {sorted.map((row) => (
          <TableRow
            key={rowKey(row)}
            className={cn(onRowClick && "cursor-pointer")}
            onClick={onRowClick && (() => onRowClick(row))}
          >
            {columns.map((column) => (
              <TableCell key={column.key} className={cellClass(column)}>
                {column.cell(row)}
              </TableCell>
            ))}
          </TableRow>
        ))}
        {rows.length === 0 && (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={columns.length} className="py-12 text-center whitespace-normal text-muted-foreground">
              {empty}
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}

/** A phone is too narrow for more than three columns, so each row becomes its own block. */
function RowCards<T>({ columns, rows, rowKey, onRowClick }: { columns: Column<T>[]; rows: T[]; rowKey: (row: T) => string; onRowClick?: (row: T) => void }) {
  const [title, ...rest] = columns;
  const corner = rest.find((c) => c.key === "status") ?? rest.findLast((c) => c.align === "right" && c.header);
  const actions = rest.filter((c) => !c.header);
  const facts = rest.filter((c) => c !== corner && c.header && (!c.from || c.from === "sm"));
  return (
    <ul className="-mt-px divide-y border-t text-sm">
      {rows.map((row) => (
        <li key={rowKey(row)} onClick={onRowClick && (() => onRowClick(row))} className={cn("px-5 py-4", onRowClick && "cursor-pointer active:bg-muted/60")}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 text-[0.95rem] [&_.truncate]:max-w-full">{title.cell(row)}</div>
            {corner && <div className="shrink-0 text-right font-medium tabular-nums">{corner.cell(row)}</div>}
          </div>
          {facts.length > 0 && (
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
              {facts.map((c) => (
                <div key={c.key} className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{c.header}</dt>
                  <dd className="mt-0.5 break-words">{c.cell(row)}</dd>
                </div>
              ))}
            </dl>
          )}
          {actions.length > 0 && <div className="mt-3 flex flex-wrap gap-2 empty:hidden">{actions.map((c) => <div key={c.key} className="empty:hidden">{c.cell(row)}</div>)}</div>}
        </li>
      ))}
    </ul>
  );
}

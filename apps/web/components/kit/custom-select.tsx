"use client";

import { Select as SelectPrimitive } from "@base-ui/react/select";
import { CheckIcon, ChevronDownIcon, Search, X } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

const EMPTY_SENTINEL = "__EMPTY__";

interface ParsedOption {
  kind: "option";
  value: string;
  label: string;
  node: React.ReactNode;
  disabled?: boolean;
}

interface ParsedGroup {
  kind: "group";
  label: string;
  items: ParsedOption[];
}

type ParsedEntry = ParsedOption | ParsedGroup;

function textFromNode(node: React.ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textFromNode).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return textFromNode(node.props.children);
  }
  return "";
}

function parseSelectChildren(children: React.ReactNode): ParsedEntry[] {
  const entries: ParsedEntry[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.type === React.Fragment) {
      entries.push(...parseSelectChildren((child.props as { children?: React.ReactNode }).children));
      return;
    }
    if (child.type === "option") {
      const props = child.props as React.OptionHTMLAttributes<HTMLOptionElement>;
      const label = textFromNode(props.children);
      const rawValue = props.value !== undefined ? String(props.value) : label;
      entries.push({
        kind: "option",
        value: rawValue,
        label: label || rawValue,
        node: props.children,
        disabled: props.disabled,
      });
    } else if (child.type === "optgroup") {
      const props = child.props as React.OptgroupHTMLAttributes<HTMLOptGroupElement>;
      const groupItems = parseSelectChildren(props.children).filter(
        (e): e is ParsedOption => e.kind === "option",
      );
      entries.push({
        kind: "group",
        label: props.label ?? "",
        items: groupItems,
      });
    }
  });
  return entries;
}

function flattenOptions(entries: ParsedEntry[]): ParsedOption[] {
  return entries.flatMap((e) => (e.kind === "option" ? [e] : e.items));
}

const toInternal = (val: string) => (val === "" ? EMPTY_SENTINEL : val);
const fromInternal = (val: string | null) =>
  val === null || val === EMPTY_SENTINEL ? "" : val;

export interface CustomSelectProps {
  id?: string;
  name?: string;
  value?: string | number;
  defaultValue?: string | number;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  placeholder?: string;
  searchable?: boolean;
  "aria-label"?: string;
  onChange?: (event: {
    target: { value: string; name?: string };
    currentTarget: { value: string; name?: string };
  }) => void;
  children?: React.ReactNode;
}

/**
 * Enterprise custom dropdown with Base UI positioning, keyboard support,
 * smooth elevation, and automatic search when lists grow long.
 */
export function CustomSelect({
  id,
  name,
  value,
  defaultValue,
  disabled,
  required,
  className,
  placeholder,
  searchable,
  "aria-label": ariaLabel,
  onChange,
  children,
}: CustomSelectProps) {
  const entries = React.useMemo(() => parseSelectChildren(children), [children]);
  const flat = React.useMemo(() => flattenOptions(entries), [entries]);
  const firstEnabled = flat.find((o) => !o.disabled)?.value ?? "";

  const isControlled = value !== undefined;
  const initialUncontrolled =
    defaultValue !== undefined ? String(defaultValue) : firstEnabled;

  const [internalVal, setInternalVal] = React.useState<string>(initialUncontrolled);
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");

  const activeValue = isControlled ? String(value) : internalVal;
  const selectedOption = flat.find((o) => o.value === activeValue);
  const showSearch = searchable ?? flat.length >= 8;

  const normalizedQuery = query.trim().toLowerCase();
  const filteredEntries = React.useMemo(() => {
    if (!normalizedQuery) return entries;
    return entries
      .map((entry): ParsedEntry | null => {
        if (entry.kind === "option") {
          return entry.label.toLowerCase().includes(normalizedQuery) ? entry : null;
        }
        const matched = entry.items.filter((i) =>
          i.label.toLowerCase().includes(normalizedQuery),
        );
        return matched.length ? { ...entry, items: matched } : null;
      })
      .filter((e): e is ParsedEntry => e !== null);
  }, [entries, normalizedQuery]);

  const hasMatches = flattenOptions(filteredEntries).length > 0;

  const handleSelect = (nextInternal: string | null) => {
    const next = fromInternal(nextInternal);
    if (!isControlled) setInternalVal(next);
    if (onChange) {
      const target = { value: next, name };
      onChange({ target, currentTarget: target });
    }
  };

  return (
    <>
      {name && (
        <input
          type="hidden"
          name={name}
          value={activeValue}
          required={required}
          disabled={disabled}
        />
      )}
      <SelectPrimitive.Root
        value={toInternal(activeValue)}
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (!nextOpen) setQuery("");
        }}
        onValueChange={handleSelect}
        disabled={disabled}
      >
        <SelectPrimitive.Trigger
          id={id}
          aria-label={ariaLabel}
          data-slot="select-trigger"
          className={cn(
            "group/select flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-input bg-card px-3.5 text-left text-sm font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.05)] transition-all outline-none select-none hover:border-foreground/30 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15 data-popup-open:border-primary data-popup-open:ring-3 data-popup-open:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:border-white/25",
            className,
          )}
        >
          <span
            className={cn(
              "min-w-0 flex-1 truncate",
              !selectedOption && "font-normal text-muted-foreground",
            )}
          >
            {selectedOption ? selectedOption.node : (placeholder ?? "Select…")}
          </span>
          <SelectPrimitive.Icon
            render={
              <ChevronDownIcon className="pointer-events-none size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-popup-open/select:rotate-180 group-data-popup-open/select:text-primary" />
            }
          />
        </SelectPrimitive.Trigger>

        <SelectPrimitive.Portal>
          <SelectPrimitive.Positioner
            side="bottom"
            sideOffset={6}
            align="start"
            alignItemWithTrigger={false}
            className="isolate z-50"
          >
            <SelectPrimitive.Popup
              data-slot="select-content"
              className="relative isolate z-50 min-w-[max(var(--anchor-width),12rem)] max-w-[min(26rem,92vw)] origin-(--transform-origin) overflow-hidden rounded-2xl border border-border/80 bg-popover/98 text-popover-foreground shadow-[0_16px_40px_-10px_rgba(15,23,42,0.2),0_4px_14px_-4px_rgba(15,23,42,0.08)] backdrop-blur-md duration-150 dark:shadow-[0_20px_48px_-10px_rgba(0,0,0,0.75)] data-[side=bottom]:slide-in-from-top-1.5 data-[side=top]:slide-in-from-bottom-1.5 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
            >
              {showSearch && (
                <div
                  className="border-b border-border/80 p-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key !== "Escape") e.stopPropagation();
                      }}
                      placeholder="Search…"
                      aria-label="Filter options"
                      className="h-8 w-full rounded-lg bg-muted/70 pr-7 pl-8 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/25"
                    />
                    {query && (
                      <button
                        type="button"
                        aria-label="Clear search"
                        onClick={() => setQuery("")}
                        className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        <X className="size-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              <SelectPrimitive.List className="scroll-slim max-h-64 space-y-0.5 overflow-y-auto p-1.5">
                {!hasMatches ? (
                  <p className="px-3 py-5 text-center text-xs text-muted-foreground">
                    No matching option
                  </p>
                ) : (
                  filteredEntries.map((entry, idx) =>
                    entry.kind === "option" ? (
                      <OptionRow key={`${entry.value}-${idx}`} option={entry} />
                    ) : (
                      <SelectPrimitive.Group key={`${entry.label}-${idx}`} className="py-0.5">
                        <SelectPrimitive.GroupLabel className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground/80 uppercase">
                          {entry.label}
                        </SelectPrimitive.GroupLabel>
                        {entry.items.map((opt, j) => (
                          <OptionRow key={`${opt.value}-${j}`} option={opt} />
                        ))}
                      </SelectPrimitive.Group>
                    ),
                  )
                )}
              </SelectPrimitive.List>
            </SelectPrimitive.Popup>
          </SelectPrimitive.Positioner>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </>
  );
}

function OptionRow({ option }: { option: ParsedOption }) {
  return (
    <SelectPrimitive.Item
      value={toInternal(option.value)}
      disabled={option.disabled}
      className="relative flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-xl py-2 pr-9 pl-3 text-sm font-medium transition-colors outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-selected:bg-accent/70 data-selected:font-semibold data-selected:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-45"
    >
      <SelectPrimitive.ItemText className="flex flex-1 items-center gap-2 truncate">
        {option.node}
      </SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator
        render={
          <span className="pointer-events-none absolute right-2.5 flex size-5 items-center justify-center rounded-full bg-primary/12 text-primary" />
        }
      >
        <CheckIcon className="size-3.5 stroke-[2.5]" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

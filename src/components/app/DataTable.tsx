import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Columns3, Download, MoreHorizontal, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { exportCsv, exportExcel } from "@/lib/export";
import { Empty } from "./common";

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  sort?: (row: T) => string | number;
  text?: (row: T) => string;
  defaultHidden?: boolean;
  className?: string;
};

export type View<T> = { key: string; label: string; filter: (row: T) => boolean };
export type FilterDef<T> = { key: string; label: string; options: { value: string; label: string }[]; get: (row: T) => string | null | undefined };
export type RowAction<T> = { label: string; onSelect: (row: T) => void; destructive?: boolean };

type Props<T> = {
  rows: T[];
  columns: Column<T>[];
  getId: (row: T) => string;
  views?: View<T>[];
  filters?: FilterDef<T>[];
  onRowClick?: (row: T) => void;
  rowActions?: (row: T) => RowAction<T>[];
  bulkActions?: (selected: T[], clear: () => void) => ReactNode;
  exportName?: string;
  toolbar?: ReactNode;
  pageSize?: number;
  emptyText?: string;
};

export function DataTable<T>({ rows, columns, getId, views, filters = [], onRowClick, rowActions, bulkActions, exportName, toolbar, pageSize = 20, emptyText = "No records match this view." }: Props<T>) {
  const [view, setView] = useState(views?.[0]?.key ?? "");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set(columns.filter((c) => c.defaultHidden).map((c) => c.key)));
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  const visibleCols = columns.filter((c) => !hidden.has(c.key));
  const textOf = (c: Column<T>, r: T) => (c.text ? c.text(r) : c.sort ? String(c.sort(r)) : "");

  const filtered = useMemo(() => {
    const v = views?.find((x) => x.key === view);
    const needle = q.trim().toLowerCase();
    let out = rows.filter((r) => {
      if (v && !v.filter(r)) return false;
      for (const f of filters) {
        const val = filterVals[f.key];
        if (val && val !== "__all" && f.get(r) !== val) return false;
      }
      if (needle) return columns.some((c) => textOf(c, r).toLowerCase().includes(needle));
      return true;
    });
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col?.sort) {
        const get = col.sort;
        out = [...out].sort((a, b) => {
          const x = get(a), y = get(b);
          return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
        });
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, view, q, sort, filterVals, views, filters, columns]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages - 1);
  const pageRows = filtered.slice(cur * pageSize, cur * pageSize + pageSize);
  const selectedRows = rows.filter((r) => selected.has(getId(r)));
  const allOnPage = pageRows.length > 0 && pageRows.every((r) => selected.has(getId(r)));
  const activeFilters = Object.values(filterVals).filter((v) => v && v !== "__all").length;

  const doExport = (kind: "csv" | "xls") => {
    const cols = columns.filter((c) => c.text || c.sort);
    const data = (selectedRows.length ? selectedRows : filtered).map((r) => cols.map((c) => textOf(c, r)));
    (kind === "csv" ? exportCsv : exportExcel)(exportName ?? "export", cols.map((c) => c.header), data);
  };

  return (
    <div className="rounded-md border bg-card shadow-panel">
      {views && views.length > 1 && (
        <div className="flex gap-0 overflow-x-auto border-b px-2">
          {views.map((v) => {
            const count = rows.filter(v.filter).length;
            return (
              <button
                key={v.key}
                onClick={() => { setView(v.key); setPage(0); }}
                className={cn(
                  "relative whitespace-nowrap px-3 py-2 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground",
                  view === v.key && "text-primary after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary",
                )}
              >
                {v.label} <span className="ml-1 rounded-sm bg-muted px-1 text-[11px] tabular-nums text-muted-foreground">{count}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 border-b px-2 py-2">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="Search records" className="h-8 pl-7 text-[13px]" aria-label="Search records" />
        </div>
        {filters.length > 0 && (
          <Button variant={showFilters || activeFilters ? "secondary" : "outline"} size="sm" className="h-8" onClick={() => setShowFilters((s) => !s)}>
            <SlidersHorizontal className="size-3.5" /> Filters{activeFilters ? ` (${activeFilters})` : ""}
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-8"><Columns3 className="size-3.5" /> Columns</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel>Visible columns</DropdownMenuLabel>
            {columns.map((c) => (
              <DropdownMenuCheckboxItem
                key={c.key}
                checked={!hidden.has(c.key)}
                onSelect={(e) => e.preventDefault()}
                onCheckedChange={(on) => setHidden((h) => { const n = new Set(h); if (on) n.delete(c.key); else n.add(c.key); return n; })}
              >
                {c.header}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {exportName && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8"><Download className="size-3.5" /> Export</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>{selectedRows.length ? `${selectedRows.length} selected` : `${filtered.length} in view`}</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => doExport("csv")}>Export CSV</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => doExport("xls")}>Export Excel</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <div className="ml-auto flex items-center gap-2">{toolbar}</div>
      </div>
      {showFilters && filters.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b bg-muted/40 px-2 py-2">
          {filters.map((f) => (
            <Select key={f.key} value={filterVals[f.key] ?? "__all"} onValueChange={(v) => { setFilterVals((s) => ({ ...s, [f.key]: v })); setPage(0); }}>
              <SelectTrigger className="h-8 w-44 bg-card text-[12.5px]" aria-label={f.label}><SelectValue placeholder={f.label} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all">All {f.label.toLowerCase()}</SelectItem>
                {f.options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          ))}
          {activeFilters > 0 && (
            <Button variant="ghost" size="sm" className="h-8" onClick={() => setFilterVals({})}><X className="size-3.5" /> Clear</Button>
          )}
        </div>
      )}
      {bulkActions && selectedRows.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b bg-accent/60 px-3 py-1.5 text-[12.5px]">
          <span className="font-medium text-accent-foreground">{selectedRows.length} selected</span>
          {bulkActions(selectedRows, () => setSelected(new Set()))}
          <Button variant="ghost" size="sm" className="ml-auto h-7" onClick={() => setSelected(new Set())}>Clear selection</Button>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-b bg-muted/50 text-left">
              {bulkActions && (
                <th className="w-8 px-2 py-1.5">
                  <Checkbox
                    aria-label="Select page"
                    checked={allOnPage}
                    onCheckedChange={(on) => setSelected((s) => { const n = new Set(s); pageRows.forEach((r) => (on ? n.add(getId(r)) : n.delete(getId(r)))); return n; })}
                  />
                </th>
              )}
              {visibleCols.map((c) => (
                <th key={c.key} className={cn("whitespace-nowrap px-2 py-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground", c.className)}>
                  {c.sort ? (
                    <button
                      className="inline-flex items-center gap-1 hover:text-foreground"
                      onClick={() => setSort((s) => (s?.key === c.key ? (s.dir === 1 ? { key: c.key, dir: -1 } : null) : { key: c.key, dir: 1 }))}
                    >
                      {c.header}
                      {sort?.key === c.key && (sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
                    </button>
                  ) : c.header}
                </th>
              ))}
              {rowActions && <th className="w-8" />}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((r) => {
              const id = getId(r);
              return (
                <tr
                  key={id}
                  onClick={onRowClick ? () => onRowClick(r) : undefined}
                  className={cn("border-b last:border-0 transition-colors hover:bg-accent/40", onRowClick && "cursor-pointer", selected.has(id) && "bg-accent/50")}
                >
                  {bulkActions && (
                    <td className="px-2 py-1.5" onClick={(e) => e.stopPropagation()}>
                      <Checkbox aria-label="Select row" checked={selected.has(id)} onCheckedChange={(on) => setSelected((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; })} />
                    </td>
                  )}
                  {visibleCols.map((c) => <td key={c.key} className={cn("px-2 py-1.5 align-middle", c.className)}>{c.cell(r)}</td>)}
                  {rowActions && (
                    <td className="px-1 py-1" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-7" aria-label="Row actions"><MoreHorizontal className="size-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {rowActions(r).map((a, i) => (
                            <span key={a.label}>
                              {a.destructive && i > 0 && <DropdownMenuSeparator />}
                              <DropdownMenuItem className={a.destructive ? "text-destructive" : undefined} onSelect={() => a.onSelect(r)}>{a.label}</DropdownMenuItem>
                            </span>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
        {pageRows.length === 0 && <Empty title={emptyText} />}
      </div>
      <div className="flex items-center justify-between gap-2 border-t px-3 py-1.5 text-[12px] text-muted-foreground">
        <span className="tabular-nums">{filtered.length === 0 ? "0 records" : `${cur * pageSize + 1}–${Math.min(filtered.length, (cur + 1) * pageSize)} of ${filtered.length}`}</span>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="size-7" disabled={cur === 0} onClick={() => setPage(cur - 1)} aria-label="Previous page"><ChevronLeft className="size-4" /></Button>
          <span className="tabular-nums">Page {cur + 1} / {pages}</span>
          <Button variant="ghost" size="icon" className="size-7" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} aria-label="Next page"><ChevronRight className="size-4" /></Button>
        </div>
      </div>
    </div>
  );
}

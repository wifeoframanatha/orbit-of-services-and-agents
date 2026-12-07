import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { humanize, statusTone, type Tone } from "@/lib/format";

const toneClass: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground border-border",
  info: "bg-info-soft text-info border-info/20",
  warning: "bg-warning-soft text-warning border-warning/25",
  success: "bg-success-soft text-success border-success/20",
  danger: "bg-danger-soft text-destructive border-destructive/20",
  primary: "bg-accent text-accent-foreground border-primary/20",
};

export function Pill({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-sm border px-1.5 py-px text-[11px] font-medium", toneClass[tone], className)}>
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {children}
    </span>
  );
}

export function StatusPill({ status, className }: { status: string | null | undefined; className?: string }) {
  const s = status ?? "";
  return <Pill tone={statusTone(s)} {...(className ? { className } : {})}>{humanize(s)}</Pill>;
}

export function PageHeader({ title, description, actions, children }: { title: string; description?: string; actions?: ReactNode; children?: ReactNode }) {
  return (
    <div className="border-b bg-card px-4 pt-4 sm:px-6">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 pb-3 sm:flex sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold tracking-tight text-foreground">{title}</h1>
          {description && <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export function Panel({ title, actions, children, className, bodyClassName }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={cn("overflow-hidden rounded-md border bg-card shadow-panel", className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2">
          <h2 className="min-w-0 truncate text-[13px] font-semibold text-foreground">{title}</h2>
          {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
        </header>
      )}
      <div className={cn("p-3", bodyClassName)}>{children}</div>
    </section>
  );
}

const statBar: Record<Tone, string> = { neutral: "bg-muted-foreground/40", info: "bg-info", warning: "bg-warning", success: "bg-success", danger: "bg-destructive", primary: "bg-primary" };

export function Stat({ label, value, hint, icon, tone = "primary" }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: Tone }) {
  return (
    <div className="lift relative flex items-start gap-3 overflow-hidden rounded-md border bg-card px-3 py-3 shadow-panel">
      <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1", statBar[tone])} />
      {icon && <div className={cn("grid size-9 shrink-0 place-items-center rounded-full border", toneClass[tone])}>{icon}</div>}
      <div className="min-w-0">
        <div className="truncate text-[11.5px] font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
        <div className="text-lg font-semibold leading-tight text-foreground tabular-nums">{value}</div>
        {hint && <div className="truncate text-[11.5px] text-muted-foreground">{hint}</div>}
      </div>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 px-4 py-10 text-center">
      <div className="text-[13px] font-medium text-foreground">{title}</div>
      {children && <div className="max-w-sm text-[12.5px] text-muted-foreground">{children}</div>}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-2 border-b border-dashed py-1.5 text-[13px] last:border-0">
      <div className="text-muted-foreground">{label}</div>
      <div className="min-w-0 break-words text-foreground">{children ?? "—"}</div>
    </div>
  );
}

export function Loading() {
  return <div className="p-6 text-[13px] text-muted-foreground">Loading…</div>;
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bot, FileCheck2, ShieldCheck, Users, Workflow, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { APP_NAME, LogoMark } from "@/components/app/Logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `${APP_NAME} — Professional services operations platform` },
      { name: "description", content: "Accounting, GST, income tax, company registration, compliance and legal services delivered by verified professionals with AI-assisted workflows." },
      { property: "og:title", content: `${APP_NAME} — Professional services operations platform` },
      { property: "og:description", content: "Raise a request, track delivery and pay invoices in one client portal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const modules = [
  { icon: FileCheck2, title: "Service requests", text: "Structured intake with document checklists, SLAs and status tracking from request to completion." },
  { icon: Users, title: "Verified professionals", text: "CAs, CSs, tax practitioners and advocates matched by category, workload and rating." },
  { icon: Bot, title: "12 AI agents", text: "Requirement analysis, document extraction, vendor matching, drafting and quality checks — always with human approval." },
  { icon: Workflow, title: "Workflow engine", text: "Fifteen-stage delivery workflow with automatic history, notifications and audit trail." },
  { icon: Wallet, title: "Billing & payouts", text: "Quotations, invoices, payments and vendor payouts with platform commission calculated automatically." },
  { icon: ShieldCheck, title: "Role-based security", text: "Separate client, vendor and admin workspaces. Every record is protected at the database level." },
];

const services = ["Accounting & bookkeeping", "GST registration & returns", "Income tax & TDS", "Company & LLP registration", "ROC compliance", "Legal documentation", "Valuation & advisory"];

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b bg-card/90 backdrop-blur">
        <div aria-hidden className="brand-stripe h-[3px]" />
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <LogoMark />
          <span className="text-[15px] font-semibold tracking-tight">{APP_NAME}</span>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="ghost" size="sm"><Link to="/auth">Sign in</Link></Button>
            <Button asChild size="sm"><Link to="/auth" search={{ mode: "signup" }}>Get started</Link></Button>
          </div>
        </div>
      </header>
      <section className="hero-glow border-b bg-card">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-sm border bg-accent px-2 py-0.5 text-[12px] font-medium text-accent-foreground">Professional services, operated end to end</div>
            <h1 className="text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-[2.6rem]">
              One platform for every compliance, tax and legal task your business runs.
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
              Raise a request, upload documents once, and follow delivery by verified professionals — with AI agents preparing the groundwork and admins approving every step.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button asChild size="lg"><Link to="/auth" search={{ mode: "signup" }}>Create client account <ArrowRight className="size-4" /></Link></Button>
              <Button asChild size="lg" variant="outline"><Link to="/auth" search={{ mode: "vendor" }}>Join as a professional</Link></Button>
            </div>
          </div>
          <div className="rounded-lg border bg-background p-3 shadow-panel">
            <div className="mb-2 flex items-center justify-between text-[12px] text-muted-foreground"><span className="font-semibold text-foreground">Delivery pipeline</span><span>Live workflow</span></div>
            {[
              ["REQ-1042", "GST registration", "Under admin review", "warning"],
              ["TSK-5018", "Annual ROC filing", "In progress", "info"],
              ["TSK-5011", "Founders agreement", "Submitted for review", "warning"],
              ["TSK-5007", "Company ITR filing", "Completed", "success"],
            ].map(([code, title, status, tone]) => (
              <div key={code} className="mb-1.5 grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-2 rounded-md border bg-card px-2.5 py-2 text-[12.5px] last:mb-0">
                <span className="font-mono text-[11.5px] text-muted-foreground">{code}</span>
                <span className="truncate">{title}</span>
                <span className={tone === "success" ? "text-success" : tone === "info" ? "text-info" : "text-warning"}>{status}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-xl font-semibold tracking-tight">Everything a services firm needs, organised as applications</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m, idx) => (
            <div key={m.title} className="lift rounded-md border bg-card p-4 shadow-panel">
              <span className={`grid size-10 place-items-center rounded-lg text-white shadow-sm ${["bg-zoho-blue","bg-zoho-green","bg-zoho-red","bg-zoho-yellow"][idx % 4]}`}><m.icon className="size-5" /></span>
              <div className="mt-2 text-[14px] font-semibold">{m.title}</div>
              <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{m.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 rounded-md border bg-card p-4">
          <div className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">Service catalogue</div>
          <div className="mt-2 flex flex-wrap gap-2">{services.map((s) => <span key={s} className="rounded-sm border bg-muted px-2 py-1 text-[12.5px]">{s}</span>)}</div>
        </div>
      </section>
      <footer className="border-t bg-card py-6 text-center text-[12px] text-muted-foreground">© {new Date().getFullYear()} {APP_NAME}</footer>
    </div>
  );
}

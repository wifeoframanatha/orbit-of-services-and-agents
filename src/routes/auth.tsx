import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { APP_NAME, LogoMark } from "@/components/app/Logo";
import { cn } from "@/lib/utils";

type Mode = "signin" | "signup" | "vendor" | "admin";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: Mode } => {
    const m = s["mode"];
    return m === "signup" || m === "vendor" || m === "signin" || m === "admin" ? { mode: m } : {};
  },
  head: () => ({
    meta: [
      { title: `Sign in — ${APP_NAME}` },
      { name: "description", content: `Sign in or create your ${APP_NAME} client or professional account.` },
      { property: "og:title", content: `Sign in — ${APP_NAME}` },
      { property: "og:description", content: "Access your client portal, delivery workspace or operations console." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const VENDOR_CATEGORIES = ["CA", "CS", "Tax Practitioner", "Advocate"];

function AuthPage() {
  const search = Route.useSearch();
  const [mode, setMode] = useState<Mode>(search.mode ?? "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("CA");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin" || mode === "admin") {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (mode === "admin") {
          const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
          let isAdmin = (roles ?? []).some((r) => r.role === "admin");
          if (!isAdmin) {
            const { data: exists } = await supabase.rpc("admin_exists");
            if (exists === false) isAdmin = !!(await supabase.rpc("claim_first_admin")).data;
          }
          if (!isAdmin) { await supabase.auth.signOut(); throw new Error("This account does not have admin access."); }
          navigate({ to: "/admin" });
          return;
        }
        navigate({ to: "/dashboard" });
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
            data: { full_name: name, signup_role: mode === "vendor" ? "vendor" : "client", vendor_category: mode === "vendor" ? category : "" },
          },
        });
        if (error) throw error;
        if (data.session) navigate({ to: "/dashboard" });
        else toast.success("Check your email to confirm your account, then sign in.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    const res = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/dashboard` });
    if (res.error) toast.error(res.error.message ?? "Google sign-in failed");
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_minmax(0,32rem)]">
      <div className="hidden flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-2"><LogoMark /><span className="text-[15px] font-semibold text-sidebar-accent-foreground">{APP_NAME}</span></div>
        <div>
          <h2 className="max-w-md text-2xl font-semibold leading-snug text-sidebar-accent-foreground">Clients, professionals and operations — one connected workspace.</h2>
          <ul className="mt-6 space-y-2 text-[13.5px]">
            <li>• Client portal for requests, documents and payments</li>
            <li>• Delivery workspace for verified professionals</li>
            <li>• Operations console with AI agents and workflows</li>
          </ul>
        </div>
        <div className="text-[12px] text-sidebar-foreground/60">Protected by role-based access at the database level.</div>
      </div>
      <div className="flex items-center justify-center bg-card p-6">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex items-center gap-2 lg:hidden"><LogoMark /><span className="font-semibold">{APP_NAME}</span></div>
          <h1 className="text-xl font-semibold tracking-tight">{mode === "signin" ? "Sign in" : mode === "admin" ? "Admin sign in" : mode === "vendor" ? "Join as a professional" : "Create a client account"}</h1>
          <p className="mt-1 text-[13px] text-muted-foreground">{mode === "admin" ? "Manage client requests and assign them to professionals." : mode === "signin" ? "Welcome back. Enter your details to continue." : "It takes less than a minute."}</p>
          <div className="mt-5 grid grid-cols-4 rounded-md border bg-muted p-0.5 text-[12.5px]">
            {(["signin", "signup", "vendor", "admin"] as const).map((m) => (
              <button key={m} type="button" onClick={() => setMode(m)} className={cn("rounded px-2 py-1.5 font-medium text-muted-foreground", mode === m && "bg-card text-foreground shadow-panel")}>
                {m === "signin" ? "Sign in" : m === "signup" ? "Client" : m === "vendor" ? "Professional" : "Admin"}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="mt-4 space-y-3">
            {(mode === "signup" || mode === "vendor") && (
              <div className="space-y-1"><Label htmlFor="name">Full name</Label><Input id="name" required value={name} onChange={(e) => setName(e.target.value)} /></div>
            )}
            {mode === "vendor" && (
              <div className="space-y-1">
                <Label>Professional category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger aria-label="Professional category"><SelectValue /></SelectTrigger>
                  <SelectContent>{VENDOR_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1"><Label htmlFor="email">Work email</Label><Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor="password">Password</Label><Input id="password" type="password" required minLength={8} autoComplete={mode === "signin" || mode === "admin" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
            <Button type="submit" className="w-full" disabled={busy}>{busy ? "Please wait…" : mode === "signin" || mode === "admin" ? "Sign in" : "Create account"}</Button>
          </form>
          <div className="my-4 flex items-center gap-2 text-[11.5px] text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
          <Button variant="outline" className="w-full" onClick={google}>
            <svg viewBox="0 0 48 48" className="size-4" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
            Continue with Google
          </Button>
          <p className="mt-3 text-center text-[11.5px] text-muted-foreground">Google sign-in creates a client account.</p>
        </div>
      </div>
    </div>
  );
}

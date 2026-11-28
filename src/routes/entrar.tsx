import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AuthLayout } from "@/components/app/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { s } from "@/i18n/strings";
import { planSearch } from "@/lib/access";

export const Route = createFileRoute("/entrar")({
  validateSearch: planSearch,
  head: () => ({
    meta: [
      { title: "Entrar · Doce Sonho" },
      { name: "description", content: "Acesse sua conta do Doce Sonho." },
      { property: "og:title", content: "Entrar · Doce Sonho" },
      { property: "og:description", content: "Acesse sua conta do Doce Sonho." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Entrar,
});

function Entrar() {
  const { plano } = Route.useSearch();
  const navigate = useNavigate();
  async function openApp() {
    if (plano) await navigate({ to: "/app/conta", search: { plano }, replace: true });
    else await navigate({ to: "/app", replace: true });
  }
  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data, error }) => {
      if (!active || error || !data.user) return;
      if (plano) void navigate({ to: "/app/conta", search: { plano }, replace: true });
      else void navigate({ to: "/app", replace: true });
    });
    return () => { active = false; };
  }, [navigate, plano]);
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function onLogin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) { setMsg(error.message.includes("confirm") ? s.auth.checkEmail : s.auth.invalidLogin); return; }
    await openApp();
  }
  async function onForgot(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    });
    setBusy(false);
    if (error) toast.error(s.common.error);
    else setMsg(s.auth.forgotSent);
  }

  if (mode === "forgot") {
    return (
      <AuthLayout title={s.auth.forgotTitle} subtitle={s.auth.forgotDesc}>
        <form onSubmit={onForgot} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">{s.auth.email}</Label>
            <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {msg && <p role="status" className="rounded-xl bg-sky p-3 text-sm text-sky-foreground">{msg}</p>}
          <Button type="submit" className="w-full" disabled={busy}>{s.auth.forgotCta}</Button>
          <Button type="button" variant="ghost" className="w-full" onClick={() => { setMode("login"); setMsg(null); }}>{s.common.cancel}</Button>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={s.auth.loginTitle} subtitle={s.auth.loginSubtitle}>
      <form onSubmit={onLogin} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">{s.auth.email}</Label>
          <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">{s.auth.password}</Label>
            <Button type="button" variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => { setMode("forgot"); setMsg(null); }}>{s.auth.forgot}</Button>
          </div>
          <Input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {msg && <p role="alert" className="text-sm text-destructive">{msg}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? s.common.loading : s.auth.loginCta}</Button>
        <p className="text-center text-sm text-muted-foreground">
          {s.auth.noAccount} <Link to="/criar-conta" search={plano ? { plano } : {}} className="font-semibold text-primary-strong hover:underline">{s.auth.signupCta}</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { homeDestination, SALES_PAGE_URL } from "@/lib/access";
import { s } from "@/i18n/strings";
import { ErrorState } from "@/components/app/States";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Doce Sonho · Acesso" },
    { name: "description", content: s.tagline },
    { property: "og:title", content: "Doce Sonho · Acesso" },
    { property: "og:description", content: s.tagline },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: SalesPageRedirect,
});

function SalesPageRedirect() {
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    async function resolveDestination() {
      // Recovery links must remain in the app, never go to the sales project.
      if (new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery") {
        await navigate({ to: "/redefinir-senha", hash: window.location.hash.slice(1), replace: true });
        return;
      }
      const { data, error } = await supabase.auth.getUser();
      if (!active) return;
      // An unavailable auth service must not send a returning member to sales.
      if (error && error.name !== "AuthSessionMissingError") {
        setFailed(true);
        return;
      }
      if (homeDestination(!error && !!data.user) === "/app") {
        await navigate({ to: "/app", replace: true });
      } else {
        window.location.replace(SALES_PAGE_URL);
      }
    }
    void resolveDestination();
    return () => { active = false; };
  }, [navigate, attempt]);

  if (failed) return <main className="mx-auto flex min-h-screen max-w-md items-center justify-center px-6"><ErrorState onRetry={() => { setFailed(false); setAttempt(n => n + 1); }} /></main>;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-center">
      <p className="text-sm text-muted-foreground">
        {s.auth.salesRedirect}
        {" "}
        <a className="font-semibold underline" href={SALES_PAGE_URL}>
          {s.auth.salesFallback}
        </a>
      </p>
    </main>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/")({
  component: AppEntryRedirect,
});

function AppEntryRedirect() {
  useEffect(() => {
    window.location.replace("/entrar");
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-center">
      <p className="text-sm text-muted-foreground">
        Abrindo o aplicativo Doce Sonho…
        {" "}
        <a className="font-semibold underline" href="/entrar">
          Clique aqui se não for redirecionado.
        </a>
      </p>
    </main>
  );
}

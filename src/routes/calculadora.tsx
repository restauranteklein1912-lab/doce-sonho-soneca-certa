import { createFileRoute, redirect } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
import { s } from "@/i18n/strings";

export const Route = createFileRoute("/calculadora")({
  head: () => pageHead(s.calc.title, s.calc.subtitle),
  beforeLoad: () => {
    throw redirect({ to: "/", replace: true });
  },
});

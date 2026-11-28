import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, ShieldCheck } from "lucide-react";
import { listAdminUsers } from "@/lib/admin.functions";
import { useAppData, isPremiumProfile } from "@/lib/app-data";
import { s } from "@/i18n/strings";
import { Button } from "@/components/ui/button";
import { Empty, ErrorState, Loading, PageTitle } from "@/components/app/States";

export const Route = createFileRoute("/_authenticated/app/admin")({
  head: () => ({ meta: [
    { title: "Administração · Doce Sonho" },
    { name: "description", content: s.admin.description },
    { property: "og:title", content: "Administração · Doce Sonho" },
    { property: "og:description", content: s.admin.description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: Admin,
});

function Admin() {
  const { admin, userId } = useAppData();
  const [page, setPage] = useState(0);
  const fetchUsers = useServerFn(listAdminUsers);
  const q = useQuery({
    queryKey: ["admin-users", userId, page],
    queryFn: () => fetchUsers({ data: { page } }),
    enabled: admin,
    retry: false,
  });
  if (!admin) return <div role="alert" className="py-10 text-center text-muted-foreground">{s.admin.denied}</div>;
  return <div className="space-y-6">
    <PageTitle title={s.admin.title} subtitle={q.data ? s.admin.total(q.data.total) : s.admin.description}
      action={<Button variant="outline" size="icon" aria-label={s.common.retry} onClick={() => void q.refetch()} disabled={q.isFetching}><RefreshCw /></Button>} />
    <h2 className="flex items-center gap-2 text-lg"><ShieldCheck className="h-5 w-5" aria-hidden />{s.admin.users}</h2>
    {q.isPending ? <Loading /> : q.isError ? <ErrorState onRetry={() => void q.refetch()} /> : q.data.users.length === 0 ? <Empty>{s.admin.empty}</Empty> :
      <ul className="divide-y border-y border-border">
        {q.data.users.map(user => <li key={user.id} className="grid min-w-0 gap-3 py-4 sm:grid-cols-[1fr_auto]">
          <div className="min-w-0"><p className="break-words font-semibold">{user.display_name || s.admin.name}</p><p className="break-all text-sm text-muted-foreground">{user.email}</p><p className="mt-1 text-xs text-muted-foreground">{s.admin.created}: {new Date(user.created_at).toLocaleDateString("pt-BR")}</p></div>
          <div className="text-sm sm:text-right"><p className="font-semibold">{isPremiumProfile(user) ? s.account.premium : s.account.free}</p>{user.premium_until && <p className="text-xs text-muted-foreground">{s.account.premiumUntil(new Date(user.premium_until).toLocaleDateString("pt-BR"))}</p>}</div>
        </li>)}
      </ul>}
    <div className="flex items-center justify-between border-t border-border pt-4">
      <Button size="icon" variant="outline" aria-label={s.admin.previous} disabled={page === 0 || q.isFetching} onClick={() => setPage(p => p - 1)}><ChevronLeft /></Button>
      <span className="text-sm text-muted-foreground">{s.admin.page(page + 1)}</span>
      <Button size="icon" variant="outline" aria-label={s.admin.next} disabled={!q.data || (page + 1) * 25 >= q.data.total || q.isFetching} onClick={() => setPage(p => p + 1)}><ChevronRight /></Button>
    </div>
  </div>;
}
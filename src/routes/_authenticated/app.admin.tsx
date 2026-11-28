import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Lock, ShieldCheck } from "lucide-react";
import { useAppData } from "@/lib/app-data";
import { getAdminOverview, setUserAdminRole } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { ErrorState, Loading, PageTitle } from "@/components/app/States";
import { s } from "@/i18n/strings";

export const Route = createFileRoute("/_authenticated/app/admin")({
  head: () => ({ meta: [{ title: "Admin · Doce Sonho" }, { name: "robots", content: "noindex" }] }),
  component: AdminPage,
});

function AdminPage() {
  const { isAdmin } = useAppData();
  const qc = useQueryClient();
  const fetchOverview = useServerFn(getAdminOverview);
  const toggleAdmin = useServerFn(setUserAdminRole);
  const [busyId, setBusyId] = useState<string | null>(null);

  const q = useQuery({
    queryKey: ["admin-overview"],
    enabled: isAdmin,
    queryFn: () => fetchOverview(),
  });

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md py-10">
        <div className="card-soft space-y-4 p-6 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
            <Lock className="h-5 w-5" aria-hidden />
          </span>
          <h1 className="text-xl">{s.admin.forbiddenTitle}</h1>
          <p className="text-sm text-muted-foreground">{s.admin.forbiddenDesc}</p>
          <Button asChild variant="outline">
            <Link to="/app">{s.goHome}</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (q.isLoading) return <Loading />;
  if (q.isError || !q.data) return <ErrorState onRetry={() => q.refetch()} />;

  async function handleRoleChange(targetUserId: string, makeAdmin: boolean) {
    setBusyId(targetUserId);
    try {
      await toggleAdmin({ data: { targetUserId, makeAdmin } });
      toast.success(s.admin.roleUpdated);
      await qc.invalidateQueries({ queryKey: ["admin-overview"] });
    } catch {
      toast.error(s.common.error);
    } finally {
      setBusyId(null);
    }
  }

  const { stats, users } = q.data;
  const statCards = [
    { label: s.admin.statsUsers, value: stats.users },
    { label: s.admin.statsPremium, value: stats.premiumUsers },
    { label: s.admin.statsBabies, value: stats.babies },
    { label: s.admin.statsLogs, value: stats.sleepLogs },
    { label: s.admin.statsLeads, value: stats.leads },
  ];

  return (
    <div className="space-y-6">
      <PageTitle title={s.admin.title} subtitle={s.admin.subtitle} />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map((c) => (
          <div key={c.label} className="card-soft p-4">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className="mt-1 text-2xl font-bold">{c.value}</p>
          </div>
        ))}
      </section>

      <section className="card-soft space-y-4 p-5">
        <h2 className="text-lg">{s.admin.usersTitle}</h2>
        {users.length === 0 ? (
          <p className="text-sm text-muted-foreground">{s.admin.usersEmpty}</p>
        ) : (
          <ul className="divide-y">
            {users.map((u) => {
              const planText = u.isAdmin
                ? s.admin.planLifetime
                : u.isPremium
                  ? u.premiumUntil
                    ? `${s.admin.planActive} · ${s.account.premiumUntil(new Date(u.premiumUntil).toLocaleDateString("pt-BR"))}`
                    : s.admin.planActive
                  : s.admin.planInactive;
              return (
                <li key={u.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-semibold">{u.displayName || u.email}</p>
                      {u.isAdmin && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-peach px-2.5 py-0.5 text-xs font-semibold text-peach-foreground">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                          {u.isPrimaryAdmin ? `${s.admin.roleAdmin} · ${s.admin.primaryBadge}` : s.admin.roleAdmin}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {planText} · {s.admin.createdAt(new Date(u.createdAt).toLocaleDateString("pt-BR"))}
                    </p>
                  </div>
                  {!u.isPrimaryAdmin && (
                    <Button
                      size="sm"
                      variant={u.isAdmin ? "outline" : "soft"}
                      disabled={busyId === u.id}
                      onClick={() => handleRoleChange(u.id, !u.isAdmin)}
                    >
                      {u.isAdmin ? s.admin.removeAdmin : s.admin.makeAdmin}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

const PRIMARY_ADMIN_ID = "2941071b-99ec-4ccb-9007-d989880549ee";

async function assertAdmin(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || !data) throw new Error("forbidden");
}

/** Retorna visão geral administrativa de usuários, planos, papéis e uso do app. */
export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [profilesRes, rolesRes, babiesRes, logsRes, leadsRes] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select("id, email, display_name, is_premium, premium_until, created_at")
        .order("created_at", { ascending: false }),
      supabaseAdmin.from("user_roles").select("user_id, role"),
      supabaseAdmin.from("babies").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("sleep_logs").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("leads").select("id", { count: "exact", head: true }),
    ]);
    if (profilesRes.error || rolesRes.error) throw new Error("admin_fetch_failed");

    const rolesByUser = new Map<string, string[]>();
    for (const r of rolesRes.data ?? []) {
      const list = rolesByUser.get(r.user_id) ?? [];
      list.push(r.role);
      rolesByUser.set(r.user_id, list);
    }

    const now = Date.now();
    const users = (profilesRes.data ?? []).map((p) => {
      const roles = rolesByUser.get(p.id) ?? ["user"];
      const isAdmin = roles.includes("admin");
      const activePremium = isAdmin || (p.is_premium && (!p.premium_until || new Date(p.premium_until).getTime() > now));
      return {
        id: p.id,
        email: p.email ?? "",
        displayName: p.display_name ?? "",
        isPremium: activePremium,
        premiumUntil: p.premium_until,
        createdAt: p.created_at,
        roles,
        isAdmin,
        isPrimaryAdmin: p.id === PRIMARY_ADMIN_ID,
      };
    });

    return {
      stats: {
        users: users.length,
        premiumUsers: users.filter((u) => u.isPremium).length,
        babies: babiesRes.count ?? 0,
        sleepLogs: logsRes.count ?? 0,
        leads: leadsRes.count ?? 0,
      },
      users,
    };
  });

/** Concede ou remove o papel de administrador de uma conta (exceto a conta principal). */
export const setUserAdminRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { targetUserId: string; makeAdmin: boolean }) => {
    if (!input || typeof input.targetUserId !== "string" || typeof input.makeAdmin !== "boolean") {
      throw new Error("invalid_input");
    }
    return input;
  })
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    if (data.targetUserId === PRIMARY_ADMIN_ID && !data.makeAdmin) {
      throw new Error("primary_admin_protected");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.makeAdmin) {
      const { error } = await supabaseAdmin
        .from("user_roles")
        .upsert({ user_id: data.targetUserId, role: "admin" }, { onConflict: "user_id,role" });
      if (error) throw new Error("role_update_failed");
    } else {
      const { error } = await supabaseAdmin
        .from("user_roles")
        .delete()
        .eq("user_id", data.targetUserId)
        .eq("role", "admin");
      if (error) throw new Error("role_update_failed");
    }
    return { ok: true };
  });
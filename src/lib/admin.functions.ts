import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { authorizedAdminRead } from "./access";
import { z } from "zod";

export const listAdminUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ page: z.number().int().min(0).max(10000) }))
  .handler(async ({ data, context }) => authorizedAdminRead(context.supabase, context.userId, async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const start = data.page * 25;
    const result = await supabaseAdmin.from("profiles")
      .select("id,email,display_name,created_at,is_premium,premium_until", { count: "exact" })
      .order("created_at", { ascending: false }).order("id")
      .range(start, start + 24);
    if (result.error) throw new Error("admin_read_failed");
    return { users: result.data ?? [], total: result.count ?? 0 };
  }));
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Profile = Tables<"profiles">;
export type Baby = Tables<"babies">;
export type SleepLog = Tables<"sleep_logs">;
export type Wakeup = Tables<"wakeups">;

type Ctx = {
  userId: string;
  email: string;
  profile: Profile | null;
  premium: boolean;
  isAdmin: boolean;
  babies: Baby[];
  baby: Baby | null;
  setBabyId: (id: string) => void;
  refresh: () => Promise<void>;
};

const AppDataContext = createContext<Ctx | null>(null);

export function isPremiumProfile(p: Profile | null | undefined, isAdmin = false) {
  if (isAdmin) return true;
  if (!p?.is_premium) return false;
  return !p.premium_until || new Date(p.premium_until).getTime() > Date.now();
}

export function useAppDataQuery() {
  return useQuery({
    queryKey: ["app-data"],
    refetchInterval: (query) => isPremiumProfile(query.state.data?.profile, query.state.data?.isAdmin) ? 60000 : 15000,
    refetchOnWindowFocus: "always",
    queryFn: async () => {
      const { data: u, error: ue } = await supabase.auth.getUser();
      if (ue || !u.user) throw ue ?? new Error("no user");
      const { error: reconcileError } = await supabase.rpc("reconcile_my_premium");
      if (reconcileError) throw reconcileError;
      const [p, b, r] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", u.user.id).maybeSingle(),
        supabase.from("babies").select("*").eq("user_id", u.user.id).order("created_at"),
        supabase.from("user_roles").select("role").eq("user_id", u.user.id),
      ]);
      if (p.error) throw p.error;
      if (b.error) throw b.error;
      if (r.error) throw r.error;
      const isAdmin = (r.data ?? []).some((row) => row.role === "admin");
      return { userId: u.user.id, email: u.user.email ?? "", profile: p.data, isAdmin, babies: b.data ?? [] };
    },
  });
}

export function AppDataProvider({ data, children }: { data: NonNullable<ReturnType<typeof useAppDataQuery>["data"]>; children: ReactNode }) {
  const qc = useQueryClient();
  const [babyId, setBabyIdState] = useState<string | null>(null);
  const premium = isPremiumProfile(data.profile, data.isAdmin);
  const previousPremium = useRef(premium);
  useEffect(() => {
    if (previousPremium.current !== premium) {
      previousPremium.current = premium;
      // Re-fetch existing diary/library queries when their access changes.
      void qc.invalidateQueries({ predicate: (query) => query.queryKey[0] !== "app-data" });
    }
  }, [premium, qc]);
  useEffect(() => {
    setBabyIdState(localStorage.getItem("ds-baby"));
  }, []);
  const setBabyId = (id: string) => {
    localStorage.setItem("ds-baby", id);
    setBabyIdState(id);
  };
  const value = useMemo<Ctx>(() => {
    const baby = data.babies.find((b) => b.id === babyId) ?? data.babies[0] ?? null;
    return {
      userId: data.userId,
      email: data.email,
      profile: data.profile,
      premium: isPremiumProfile(data.profile, data.isAdmin),
      isAdmin: data.isAdmin,
      babies: data.babies,
      baby,
      setBabyId,
      refresh: () => qc.invalidateQueries({ queryKey: ["app-data"] }),
    };
  }, [data, babyId, qc]);
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const c = useContext(AppDataContext);
  if (!c) throw new Error("useAppData fora do provider");
  return c;
}

/** Converte Date para valor de <input type="datetime-local">. */
export function toLocalInput(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function localDayKey(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export const SALES_PAGE_URL = "https://doce-sonho-do-bebe.lovable.app";

export function homeDestination(signedIn: boolean) {
  return signedIn ? "/app" : SALES_PAGE_URL;
}

export function planSearch(search: Record<string, unknown>): { plano?: "mensal" | "anual" } {
  const plan = search["plano"];
  return plan === "mensal" || plan === "anual" ? { plano: plan } : {};
}

export type AdminUser = {
  id: string;
  email: string | null;
  display_name: string | null;
  created_at: string;
  is_premium: boolean;
  premium_until: string | null;
};

type RoleClient = {
  rpc: (name: "has_role", args: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: boolean | null; error: unknown }>;
};

/** Authorize through the caller's RLS client before invoking any privileged read. */
export async function authorizedAdminRead<T>(client: RoleClient, userId: string, read: () => Promise<T>) {
  const result = await client.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (result.error || result.data !== true) throw new Error("Forbidden");
  return read();
}
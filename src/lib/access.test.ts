import { describe, expect, it, vi } from "vitest";
import { authorizedAdminRead, homeDestination, planSearch } from "./access";

describe("member access", () => {
  it("signed-in home never sends a member to sales", () => expect(homeDestination(true)).toBe("/app"));
  it("visitors keep the existing sales destination", () => expect(homeDestination(false)).toBe("https://doce-sonho-do-bebe.lovable.app"));
  it("preserves the two commercial plan selections only", () => {
    expect(planSearch({ plano: "mensal" })).toEqual({ plano: "mensal" });
    expect(planSearch({ plano: "anual" })).toEqual({ plano: "anual" });
    expect(planSearch({ plano: "https://example.org" })).toEqual({});
  });
});

describe("server administrative authorization", () => {
  it("authorizes the authenticated caller's admin role, not their email", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
    const read = vi.fn().mockResolvedValue({ users: [] });
    await expect(authorizedAdminRead({ rpc }, "2941071b-99ec-4ccb-9007-d989880549ee", read)).resolves.toEqual({ users: [] });
    expect(rpc).toHaveBeenCalledWith("has_role", { _user_id: "2941071b-99ec-4ccb-9007-d989880549ee", _role: "admin" });
    expect(read).toHaveBeenCalledOnce();
  });
  it("ordinary users cannot run privileged reads", async () => {
    const read = vi.fn();
    await expect(authorizedAdminRead({ rpc: vi.fn().mockResolvedValue({ data: false, error: null }) }, "ordinary-user", read)).rejects.toThrow("Forbidden");
    expect(read).not.toHaveBeenCalled();
  });
  it("role-check failures deny access", async () => {
    const read = vi.fn();
    await expect(authorizedAdminRead({ rpc: vi.fn().mockResolvedValue({ data: true, error: new Error("unavailable") }) }, "user", read)).rejects.toThrow("Forbidden");
    expect(read).not.toHaveBeenCalled();
  });
});
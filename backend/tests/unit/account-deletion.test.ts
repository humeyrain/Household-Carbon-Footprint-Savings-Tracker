import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteAccount } from "../../src/modules/auth/account-deletion.service";

const { query, release, connect, verify } = vi.hoisted(() => ({
  query: vi.fn(),
  release: vi.fn(),
  connect: vi.fn(),
  verify: vi.fn(),
}));
vi.mock("../../src/db/pool", () => ({ getPool: () => ({ connect }) }));
vi.mock("../../src/modules/auth/password.service", () => ({ verifyPassword: verify }));

const valid = { password: "ExamplePassword123", confirmDeletion: true };
beforeEach(() => {
  vi.resetAllMocks();
  connect.mockResolvedValue({ query, release });
  query.mockResolvedValue({ rows: [] });
  query.mockImplementation(async (sql: string) => ({
    rows: sql.startsWith("SELECT") ? [{ password_hash: "stored-hash" }] : [],
  }));
  verify.mockResolvedValue(true);
});

describe("Account deletion transaction", () => {
  it.each([
    { password: valid.password },
    { ...valid, confirmDeletion: false },
    { ...valid, userId: "other" },
    { ...valid, password: "" },
    { ...valid, password: "é".repeat(37) },
  ])("rejects invalid input without DB access", async (input) => {
    await expect(deleteAccount("123", input)).rejects.toThrow();
    expect(connect).not.toHaveBeenCalled();
  });
  it("checks the password and deletes only the authenticated account", async () => {
    await deleteAccount("123", valid);
    expect(verify).toHaveBeenCalledWith(valid.password, "stored-hash");
    expect(query.mock.calls).toEqual([
      ["BEGIN"],
      ["SELECT password_hash FROM public.users WHERE id = $1 FOR UPDATE", ["123"]],
      ["DELETE FROM public.users WHERE id = $1", ["123"]],
      ["COMMIT"],
    ]);
    expect(release).toHaveBeenCalledOnce();
  });
  it("rolls back a wrong password", async () => {
    verify.mockResolvedValue(false);
    await expect(deleteAccount("123", valid)).rejects.toThrow("INVALID_CREDENTIALS");
    expect(query.mock.calls.map(([sql]) => sql)).toEqual([
      "BEGIN",
      "SELECT password_hash FROM public.users WHERE id = $1 FOR UPDATE",
      "ROLLBACK",
    ]);
    expect(release).toHaveBeenCalledOnce();
  });
  it("rejects a missing user", async () => {
    query.mockResolvedValue({ rows: [] });
    await expect(deleteAccount("123", valid)).rejects.toThrow("INVALID_CREDENTIALS");
    expect(verify).not.toHaveBeenCalled();
    expect(query).toHaveBeenLastCalledWith("ROLLBACK");
    expect(release).toHaveBeenCalledOnce();
  });
  it("rolls back if deletion fails", async () => {
    query.mockImplementation(async (sql: string) => {
      if (sql.startsWith("DELETE")) throw new Error("DB failure");
      return { rows: [{ password_hash: "stored-hash" }] };
    });
    await expect(deleteAccount("123", valid)).rejects.toThrow("DB failure");
    expect(query).toHaveBeenLastCalledWith("ROLLBACK");
    expect(release).toHaveBeenCalledOnce();
  });
});

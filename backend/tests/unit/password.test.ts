import {
  describe,
  it,
  expect,
} from "vitest";

import {
  hashPassword,
  verifyPassword,
  validatePassword,
} from "../../src/modules/auth/password.service";

import {
  registrationSchema,
} from "../../src/modules/auth/auth.validation";

describe("Password security", () => {
  it("hashes passwords instead of storing plaintext", async () => {
    const password = "TestPassword123";

    const hash = await hashPassword(password);

    expect(hash).not.toBe(password);

    expect(
      await verifyPassword(password, hash)
    ).toBe(true);
  });

  it("rejects an incorrect password", async () => {
    const hash =
      await hashPassword("CorrectPassword123");

    expect(
      await verifyPassword("WrongPassword", hash)
    ).toBe(false);
  });

  it("rejects short passwords", () => {
    expect(
      () => validatePassword("abc")
    ).toThrow("PASSWORD_TOO_SHORT");
  });

  it("rejects passwords exceeding 72 bytes", () => {
    expect(
      () => validatePassword("a".repeat(73))
    ).toThrow("PASSWORD_TOO_LONG");
  });

  it("normalizes an email address", () => {
    const result = registrationSchema.parse({
      email: "  TEST@EXAMPLE.COM  ",
      password: "ValidPassword123",
    });

    expect(result.email)
      .toBe("test@example.com");
  });

  it("rejects invalid email addresses", () => {
    const result = registrationSchema.safeParse({
      email: "invalid-email",
      password: "ValidPassword123",
    });

    expect(result.success).toBe(false);
  });
});
import { afterEach, describe, expect, it, vi } from "vitest";
import { isClerkConfigured } from "@/shared/auth/clerk-config";
import { resolveDatabaseUrl } from "@/shared/db/prisma";

describe("resolveDatabaseUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prefers DATABASE_URL_TEST in Vitest test environments", () => {
    vi.stubEnv("DATABASE_URL", "postgresql://prod");
    vi.stubEnv("DATABASE_URL_TEST", "postgresql://test");

    expect(resolveDatabaseUrl()).toBe("postgresql://test");
  });

  it("falls back to DATABASE_URL when DATABASE_URL_TEST is unset", () => {
    vi.stubEnv("DATABASE_URL", "postgresql://dev");
    vi.stubEnv("DATABASE_URL_TEST", "");
    delete process.env.DATABASE_URL_TEST;

    expect(resolveDatabaseUrl()).toBe("postgresql://dev");
  });

  it("throws when neither database URL is configured", () => {
    delete process.env.DATABASE_URL;
    delete process.env.DATABASE_URL_TEST;

    expect(() => resolveDatabaseUrl()).toThrow(/DATABASE_URL_TEST/);
  });
});

describe("isClerkConfigured", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns false for placeholder keys", () => {
    vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "pk_test_replace_me");
    vi.stubEnv("CLERK_SECRET_KEY", "sk_test_replace_me");

    expect(isClerkConfigured()).toBe(false);
  });

  it("rejects copied .env.example placeholders", () => {
    vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "pk_test_replace_with_your_publishable_key");
    vi.stubEnv("CLERK_SECRET_KEY", "sk_test_replace_with_your_secret_key");

    expect(isClerkConfigured()).toBe(false);
  });

  it("returns true for real Clerk key prefixes", () => {
    vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "pk_test_real123");
    vi.stubEnv("CLERK_SECRET_KEY", "sk_test_real123");

    expect(isClerkConfigured()).toBe(true);
  });
});

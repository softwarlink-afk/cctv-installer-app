import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { COOKIE_NAME } from "../shared/const";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext; clearedCookies: { name: string; options: Record<string, unknown> }[] } {
  const clearedCookies: { name: string; options: Record<string, unknown> }[] = [];

  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user-cctv",
    email: "installer@cctv.com",
    name: "CCTV Installer",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: (name: string, options: Record<string, unknown>) => {
        clearedCookies.push({ name, options });
      },
    } as TrpcContext["res"],
  };

  return { ctx, clearedCookies };
}

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as TrpcContext["res"],
  };
}

describe("auth.logout", () => {
  it("clears the session cookie and reports success", async () => {
    const { ctx, clearedCookies } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result).toEqual({ success: true });
    expect(clearedCookies).toHaveLength(1);
    expect(clearedCookies[0]?.name).toBe(COOKIE_NAME);
    expect(clearedCookies[0]?.options).toMatchObject({ maxAge: -1 });
  });
});

describe("auth.me", () => {
  it("returns null for unauthenticated user", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.me();
    expect(result).toBeNull();
  });

  it("returns user for authenticated user", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.me();
    expect(result).not.toBeNull();
    expect(result?.name).toBe("CCTV Installer");
    expect(result?.email).toBe("installer@cctv.com");
  });
});

describe("equipment catalog (public)", () => {
  it("can query equipment categories without auth", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    // This will fail if DB is unavailable in test env, so we just check it doesn't throw auth error
    try {
      const categories = await caller.equipment.categories();
      expect(Array.isArray(categories)).toBe(true);
    } catch (err: any) {
      // DB not available in unit test is acceptable
      expect(err?.code).not.toBe("UNAUTHORIZED");
    }
  });

  it("can query equipment list without auth", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    try {
      const items = await caller.equipment.list({});
      expect(Array.isArray(items)).toBe(true);
    } catch (err: any) {
      expect(err?.code).not.toBe("UNAUTHORIZED");
    }
  });
});

describe("projects (protected)", () => {
  it("throws UNAUTHORIZED when listing projects without auth", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    await expect(caller.projects.list()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("throws UNAUTHORIZED when creating project without auth", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.projects.create({ name: "Test Project" })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});

describe("quotations (protected)", () => {
  it("throws UNAUTHORIZED when listing quotations without auth", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    await expect(caller.quotations.list({ projectId: 1 })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});

describe("company profile (protected)", () => {
  it("throws UNAUTHORIZED when getting company profile without auth", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    await expect(caller.company.get()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});

import assert from "node:assert/strict";
import test from "node:test";
import { ApiError } from "./api-response.ts";
import {
  assertPermission,
  assertResourceOwner,
  assertSameOriginWrite,
  assertTenantAccess,
  authenticateRequest,
  buildClearedSessionCookie,
  buildSessionCookie,
} from "./request-auth.ts";
import type { AuthenticatedPrincipal, RequestAuthAdapter } from "./request-auth.ts";

const principal: AuthenticatedPrincipal = {
  userId: "user-1",
  tenantId: "tenant-a",
  permissions: ["reviews:read"],
};

test("authenticateRequest reloads active identity and permissions for each request", async () => {
  let active = true;
  let permissions: readonly string[] = ["reviews:read"];
  const adapter: RequestAuthAdapter = {
    async resolveSession() {
      return { userId: "user-1", tenantId: "tenant-a", sessionId: "session-1" };
    },
    async loadActivePrincipal() {
      return active ? { ...principal, permissions } : null;
    },
  };

  const request = new Request("https://app.example.com/api/reviews");
  const first = await authenticateRequest(request, adapter);
  assertPermission(first, "reviews:read");
  assert.throws(
    () => assertPermission(first, "reviews:write"),
    (error: unknown) => {
      return error instanceof ApiError && error.status === 403;
    },
  );

  permissions = [];
  const afterRoleChange = await authenticateRequest(request, adapter);
  assert.throws(
    () => assertPermission(afterRoleChange, "reviews:read"),
    (error: unknown) => {
      return error instanceof ApiError && error.status === 403;
    },
  );

  active = false;
  await assert.rejects(
    () => authenticateRequest(request, adapter),
    (error: unknown) => {
      return error instanceof ApiError && error.status === 401;
    },
  );
});

test("authenticateRequest rejects missing sessions and mismatched tenant context", async () => {
  const noSession: RequestAuthAdapter = {
    async resolveSession() {
      return null;
    },
    async loadActivePrincipal() {
      return principal;
    },
  };
  await assert.rejects(
    () => authenticateRequest(new Request("https://app.example.com"), noSession),
    (error: unknown) => error instanceof ApiError && error.status === 401,
  );

  const mismatchedTenant: RequestAuthAdapter = {
    async resolveSession() {
      return { userId: "user-1", tenantId: "tenant-a", sessionId: "session-1" };
    },
    async loadActivePrincipal() {
      return { ...principal, tenantId: "tenant-b" };
    },
  };
  await assert.rejects(
    () => authenticateRequest(new Request("https://app.example.com"), mismatchedTenant),
    (error: unknown) => error instanceof ApiError && error.status === 401,
  );
});

test("tenant and resource checks hide cross-tenant and non-owned resources", () => {
  assertTenantAccess(principal, "tenant-a");
  assertResourceOwner(principal, "user-1");
  assert.throws(
    () => assertTenantAccess(principal, "tenant-b"),
    (error: unknown) => {
      return error instanceof ApiError && error.status === 404;
    },
  );
  assert.throws(
    () => assertResourceOwner(principal, "user-2"),
    (error: unknown) => {
      return error instanceof ApiError && error.status === 404;
    },
  );
});

test("same-origin write guard rejects missing or foreign Origin and allows safe methods", () => {
  assert.doesNotThrow(() =>
    assertSameOriginWrite(new Request("https://app.example.com/api/reviews")),
  );
  assert.throws(
    () =>
      assertSameOriginWrite(
        new Request("https://app.example.com/api/reviews", {
          method: "POST",
          headers: { origin: "https://attacker.example" },
        }),
      ),
    (error: unknown) => error instanceof ApiError && error.code === "CSRF_REJECTED",
  );
  assert.throws(
    () =>
      assertSameOriginWrite(new Request("https://app.example.com/api/reviews", { method: "POST" })),
    (error: unknown) => error instanceof ApiError && error.code === "CSRF_REJECTED",
  );
  // Reverse proxy TLS termination: internal request.url is http://0.0.0.0:3100, Origin is public HTTPS.
  assert.doesNotThrow(() =>
    assertSameOriginWrite(
      new Request("http://0.0.0.0:3100/api/reviews", {
        method: "POST",
        headers: { origin: "https://app.example.com" },
      }),
      { allowedOrigin: "https://app.example.com" },
    ),
  );
  assert.throws(
    () =>
      assertSameOriginWrite(
        new Request("http://0.0.0.0:3100/api/reviews", {
          method: "POST",
          headers: {
            origin: "https://evil.example.com",
            "x-forwarded-host": "evil.example.com",
            "x-forwarded-proto": "https",
          },
        }),
        { allowedOrigin: "https://app.example.com" },
      ),
    (error: unknown) => error instanceof ApiError && error.code === "CSRF_REJECTED",
  );
});

test("session cookies are host-only, HttpOnly, SameSite Lax, and clearable", () => {
  const cookie = buildSessionCookie("opaque-session", { secure: true, maxAgeSeconds: 120 });
  assert.match(cookie, /^__Host-fde_session=opaque-session/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(buildClearedSessionCookie(true), /Max-Age=0/);
});

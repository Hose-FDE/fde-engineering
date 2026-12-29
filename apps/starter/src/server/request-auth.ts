import { ApiError } from "./api-response.ts";

export type AuthenticatedPrincipal = {
  userId: string;
  tenantId: string;
  permissions: readonly string[];
};

export type ResolvedSession = {
  userId: string;
  tenantId: string;
  sessionId: string;
};

/**
 * Connectors must resolve sessions from server-owned state and reload current
 * account and membership data on every request. Permission claims in cookies
 * or browser storage must not be used as the authorization source.
 */
export type RequestAuthAdapter = {
  resolveSession(request: Request): Promise<ResolvedSession | null>;
  loadActivePrincipal(session: ResolvedSession): Promise<AuthenticatedPrincipal | null>;
};

export async function authenticateRequest(
  request: Request,
  adapter: RequestAuthAdapter,
): Promise<AuthenticatedPrincipal> {
  const session = await adapter.resolveSession(request);
  if (!session) {
    throw new ApiError(401, "UNAUTHORIZED", "请先登录");
  }
  const principal = await adapter.loadActivePrincipal(session);
  if (
    !principal ||
    principal.userId !== session.userId ||
    principal.tenantId !== session.tenantId
  ) {
    throw new ApiError(401, "UNAUTHORIZED", "请先登录");
  }
  return principal;
}

export function assertPermission(principal: AuthenticatedPrincipal, permission: string): void {
  if (!principal.permissions.includes(permission)) {
    throw new ApiError(403, "FORBIDDEN", "无权执行此操作");
  }
}

export function assertTenantAccess(principal: AuthenticatedPrincipal, tenantId: string): void {
  if (principal.tenantId !== tenantId) {
    throw new ApiError(404, "RESOURCE_NOT_FOUND", "未找到相关资源");
  }
}

export function assertResourceOwner(principal: AuthenticatedPrincipal, ownerId: string): void {
  if (principal.userId !== ownerId) {
    throw new ApiError(404, "RESOURCE_NOT_FOUND", "未找到相关资源");
  }
}

/**
 * Reject cookie-authenticated writes without a same-origin Origin header.
 * Behind TLS-terminating reverse proxies (Nginx / K8s Ingress), pass the
 * configured `PUBLIC_BASE_URL` origin via `allowedOrigin` rather than
 * blindly trusting forwarded Host/Proto headers.
 */
export function assertSameOriginWrite(
  request: Request,
  options?: { allowedOrigin?: string },
): void {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return;

  const origin = request.headers.get("origin");
  if (!origin) {
    throw new ApiError(403, "CSRF_REJECTED", "请求来源无效");
  }
  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(origin);
  } catch {
    throw new ApiError(403, "CSRF_REJECTED", "请求来源无效");
  }
  let expectedOrigin = new URL(request.url).origin;
  if (options?.allowedOrigin) {
    try {
      expectedOrigin = new URL(options.allowedOrigin).origin;
    } catch {
      throw new ApiError(403, "CSRF_REJECTED", "请求来源无效");
    }
  }
  if (parsedOrigin.origin !== expectedOrigin) {
    throw new ApiError(403, "CSRF_REJECTED", "请求来源无效");
  }
}

export function buildSessionCookie(
  value: string,
  options: { secure: boolean; maxAgeSeconds?: number },
): string {
  const attributes = [
    `__Host-fde_session=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (options.secure) attributes.push("Secure");
  if (options.maxAgeSeconds !== undefined) {
    attributes.push(`Max-Age=${Math.max(0, Math.floor(options.maxAgeSeconds))}`);
  }
  return attributes.join("; ");
}

export function buildClearedSessionCookie(secure: boolean): string {
  return buildSessionCookie("", { secure, maxAgeSeconds: 0 });
}

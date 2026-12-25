import crypto from "node:crypto";
import type { z } from "zod";

export type ApiSuccessEnvelope<T> = {
  ok: true;
  data: T;
  requestId: string;
};

export type ApiErrorEnvelope = {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  requestId: string;
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function resolveRequestId(headers?: Headers): string {
  const incoming = headers?.get("x-request-id")?.trim();
  if (incoming && /^[A-Za-z0-9._-]{6,64}$/.test(incoming)) {
    return incoming;
  }
  return crypto.randomUUID();
}

export function buildSuccessEnvelope<T>(data: T, requestId: string): ApiSuccessEnvelope<T> {
  return { ok: true, data, requestId };
}

export function buildErrorEnvelope(
  code: string,
  message: string,
  requestId: string,
  details?: unknown,
): ApiErrorEnvelope {
  return {
    ok: false,
    error: details !== undefined ? { code, message, details } : { code, message },
    requestId,
  };
}

export function apiOk<T>(
  data: T,
  options: { requestId?: string; status?: number; headers?: HeadersInit } = {},
) {
  const requestId = options.requestId ?? resolveRequestId();
  return Response.json(buildSuccessEnvelope(data, requestId), {
    status: options.status ?? 200,
    headers: {
      "X-Request-Id": requestId,
      "Cache-Control": "no-store",
      ...options.headers,
    },
  });
}

export function apiFail(
  status: number,
  code: string,
  message: string,
  options: { requestId?: string; details?: unknown; headers?: HeadersInit } = {},
) {
  const requestId = options.requestId ?? resolveRequestId();
  return Response.json(buildErrorEnvelope(code, message, requestId, options.details), {
    status,
    headers: {
      "X-Request-Id": requestId,
      "Cache-Control": "no-store",
      ...options.headers,
    },
  });
}

export function parseWithSchema<S extends z.ZodTypeAny>(schema: S, raw: unknown): z.infer<S> {
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new ApiError(400, "VALIDATION_ERROR", result.error.issues[0]?.message ?? "参数校验失败", {
      issues: result.error.issues,
    });
  }
  return result.data;
}

export async function runApiHandler<T>(
  headers: Headers | undefined,
  fn: (ctx: { requestId: string }) => Promise<T> | T,
) {
  const requestId = resolveRequestId(headers);
  try {
    const data = await fn({ requestId });
    return apiOk(data, { requestId });
  } catch (error) {
    if (error instanceof ApiError) {
      return apiFail(error.status, error.code, error.message, {
        requestId,
        details: error.details,
      });
    }
    const errorName = error instanceof Error ? error.name : "UnknownError";
    const errorMessage = error instanceof Error ? redactErrorMessage(error.message) : undefined;
    console.error(
      JSON.stringify({
        event: "api.unhandled_error",
        requestId,
        errorName,
        ...(errorMessage ? { errorMessage } : {}),
      }),
    );
    return apiFail(500, "INTERNAL_ERROR", "服务内部错误", { requestId });
  }
}

function redactErrorMessage(message: string): string {
  let redacted = message
    .replace(/\b(bearer\s+)\S+/gi, "$1[REDACTED]")
    .replace(
      /\b(authorization|cookie|password|secret|token|api[_-]?key)\s*([:=])\s*[^\s,;]+/gi,
      "$1$2[REDACTED]",
    );
  for (const [name, value] of Object.entries(process.env)) {
    if (value && value.length >= 8 && /secret|token|password|api.?key|credential/i.test(name)) {
      redacted = redacted.replaceAll(value, "[REDACTED]");
    }
  }
  return redacted.slice(0, 500);
}

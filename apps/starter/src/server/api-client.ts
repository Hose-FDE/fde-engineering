import type { ApiErrorEnvelope, ApiSuccessEnvelope } from "./api-response";

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;
  readonly details?: unknown;

  constructor(options: {
    status: number;
    code: string;
    message: string;
    requestId?: string;
    details?: unknown;
  }) {
    super(options.message);
    this.name = "ApiClientError";
    this.status = options.status;
    this.code = options.code;
    this.requestId = options.requestId;
    this.details = options.details;
  }
}

export type ApiFetchOptions = RequestInit & {
  timeoutMs?: number;
  onUnauthorized?: () => void;
};

/**
 * 标准前端 API 请求封装：自动解析统一信封、支持超时中止与 401 统一回调。
 */
export async function apiFetch<T>(url: string, options: ApiFetchOptions = {}): Promise<T> {
  const { timeoutMs = 15_000, onUnauthorized, headers, ...rest } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...rest,
      signal: rest.signal ?? controller.signal,
      headers: {
        ...(rest.body && !(rest.body instanceof FormData)
          ? { "Content-Type": "application/json" }
          : {}),
        ...headers,
      },
    });

    if (response.status === 401) {
      onUnauthorized?.();
    }

    const requestIdHeader = response.headers.get("x-request-id") ?? undefined;
    const payload = (await response.json().catch(() => null)) as
      ApiSuccessEnvelope<T> | ApiErrorEnvelope | null;

    if (!response.ok || !payload || !payload.ok) {
      const errorBody = payload && !payload.ok ? payload.error : undefined;
      throw new ApiClientError({
        status: response.status,
        code: errorBody?.code ?? `HTTP_${response.status}`,
        message: errorBody?.message ?? `请求失败（HTTP ${response.status}）`,
        requestId: payload?.requestId ?? requestIdHeader,
        details: errorBody?.details,
      });
    }

    return payload.data;
  } catch (error) {
    if (error instanceof ApiClientError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiClientError({
        status: 408,
        code: "REQUEST_TIMEOUT",
        message: "请求超时，请稍后重试",
      });
    }
    throw new ApiClientError({
      status: 0,
      code: "NETWORK_ERROR",
      message: error instanceof Error ? error.message : "网络请求失败",
    });
  } finally {
    clearTimeout(timer);
  }
}

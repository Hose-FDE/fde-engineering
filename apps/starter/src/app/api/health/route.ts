import { apiOk, resolveRequestId } from "@/server/api-response";
import { parseServerEnv } from "@/server/env";

export function GET(request: Request) {
  const requestId = resolveRequestId(request.headers);
  const url = new URL(request.url);
  const mode = url.searchParams.get("mode");

  if (mode === "ready") {
    let envOk = true;
    let envError: string | undefined;
    try {
      parseServerEnv(process.env);
    } catch (error) {
      envOk = false;
      envError = error instanceof Error ? error.message : "Invalid environment";
    }
    return apiOk(
      {
        status: envOk ? "ready" : "degraded",
        service: "fde-starter",
        checks: {
          env: envOk ? { ok: true } : { ok: false, message: envError },
        },
      },
      { requestId, status: envOk ? 200 : 503 },
    );
  }

  return apiOk({ status: "ok", service: "fde-starter" }, { requestId });
}

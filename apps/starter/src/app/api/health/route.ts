import { apiOk, resolveRequestId } from "@/server/api-response";
import { parseServerEnv } from "@/server/env";

export function GET(request: Request) {
  const requestId = resolveRequestId(request.headers);
  const url = new URL(request.url);
  const mode = url.searchParams.get("mode");

  if (mode === "ready") {
    let envOk = true;
    try {
      parseServerEnv(process.env);
    } catch (error) {
      envOk = false;
      console.error(
        JSON.stringify({
          event: "health.environment_invalid",
          requestId,
          errorName: error instanceof Error ? error.name : "UnknownError",
        }),
      );
    }
    return apiOk(
      {
        status: envOk ? "ready" : "degraded",
        service: "fde-starter",
        checks: {
          env: { ok: envOk },
        },
      },
      { requestId, status: envOk ? 200 : 503 },
    );
  }

  return apiOk({ status: "ok", service: "fde-starter" }, { requestId });
}

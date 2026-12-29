import { pathToFileURL } from "node:url";

const PLACEHOLDER_PATTERN =
  /change[-_ ]?me|replace[-_ ]?me|placeholder|example|demo[-_ ]?secret|local[-_ ]?compose/i;

/**
 * Single zero-dependency source of truth for production environment checks.
 * Used both by deploy/docker-entrypoint.sh (fail-fast before Next.js starts)
 * and apps/starter/src/server/env.ts (runtime validation).
 */
export function validateProductionEnv(raw) {
  const sessionSecret = raw.APP_SESSION_SECRET;
  const encryptionKey = raw.APP_CONFIG_ENCRYPTION_KEY;
  const cookieSecure = raw.APP_COOKIE_SECURE;
  const publicBaseUrl = raw.PUBLIC_BASE_URL;

  if (!sessionSecret || sessionSecret.length < 32) {
    throw new Error("APP_SESSION_SECRET must be at least 32 characters in production");
  }
  if (!encryptionKey || encryptionKey.length < 32) {
    throw new Error("APP_CONFIG_ENCRYPTION_KEY must be at least 32 characters in production");
  }
  if (sessionSecret === encryptionKey) {
    throw new Error("Production secrets must be different");
  }
  if (PLACEHOLDER_PATTERN.test(sessionSecret) || PLACEHOLDER_PATTERN.test(encryptionKey)) {
    throw new Error("Production secrets must not contain example placeholder values");
  }
  if (cookieSecure !== true && cookieSecure !== "true") {
    throw new Error("APP_COOKIE_SECURE must be true in production");
  }
  if (!publicBaseUrl) {
    throw new Error("PUBLIC_BASE_URL must be set to an HTTPS URL in production");
  }

  let parsedPublicBaseUrl;
  try {
    parsedPublicBaseUrl = new URL(publicBaseUrl);
  } catch {
    throw new Error("PUBLIC_BASE_URL must be a valid HTTPS URL in production");
  }
  if (
    parsedPublicBaseUrl.protocol !== "https:" ||
    parsedPublicBaseUrl.username ||
    parsedPublicBaseUrl.password
  ) {
    throw new Error("PUBLIC_BASE_URL must be a valid HTTPS URL in production");
  }
}

const isDirectRun =
  typeof process.argv[1] === "string" && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const runtimeMode = process.env.APP_RUNTIME_MODE ?? "production";
  if (runtimeMode === "production") {
    try {
      validateProductionEnv(process.env);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(message);
      process.exit(1);
    }
  }
}

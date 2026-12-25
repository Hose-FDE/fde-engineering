const runtimeMode = process.env.APP_RUNTIME_MODE ?? "production";
if (runtimeMode !== "production") process.exit(0);

const sessionSecret = process.env.APP_SESSION_SECRET;
const encryptionKey = process.env.APP_CONFIG_ENCRYPTION_KEY;
const publicBaseUrl = process.env.PUBLIC_BASE_URL;
const placeholderPattern =
  /change[-_ ]?me|replace[-_ ]?me|placeholder|example|demo[-_ ]?secret|local[-_ ]?compose/i;

if (!sessionSecret || sessionSecret.length < 32) {
  console.error("APP_SESSION_SECRET must be at least 32 characters in production");
  process.exit(1);
}
if (!encryptionKey || encryptionKey.length < 32) {
  console.error("APP_CONFIG_ENCRYPTION_KEY must be at least 32 characters in production");
  process.exit(1);
}
if (sessionSecret === encryptionKey) {
  console.error("Production secrets must be different");
  process.exit(1);
}
if (placeholderPattern.test(sessionSecret) || placeholderPattern.test(encryptionKey)) {
  console.error("Production secrets must not contain example placeholder values");
  process.exit(1);
}
if (process.env.APP_COOKIE_SECURE !== "true") {
  console.error("APP_COOKIE_SECURE must be true in production");
  process.exit(1);
}

let parsedPublicBaseUrl;
try {
  parsedPublicBaseUrl = new URL(publicBaseUrl);
} catch {
  console.error("PUBLIC_BASE_URL must be a valid HTTPS URL in production");
  process.exit(1);
}
if (
  parsedPublicBaseUrl.protocol !== "https:" ||
  parsedPublicBaseUrl.username ||
  parsedPublicBaseUrl.password
) {
  console.error("PUBLIC_BASE_URL must be a valid HTTPS URL in production");
  process.exit(1);
}

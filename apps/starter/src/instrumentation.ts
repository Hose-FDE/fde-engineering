/** Validate runtime configuration before Next.js accepts requests. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { parseServerEnv } = await import("./server/env");
    parseServerEnv(process.env);
  }
}

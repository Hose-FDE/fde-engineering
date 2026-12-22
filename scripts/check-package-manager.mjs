const agent = process.env.npm_config_user_agent ?? "";

if (agent && !agent.startsWith("pnpm/")) {
  const detected = agent.split(" ")[0] || "unknown";
  console.error("");
  console.error("======================================================================");
  console.error("[preinstall] BLOCKED: this repository uses pnpm only.");
  console.error("======================================================================");
  console.error(`Detected package manager: ${detected}`);
  console.error("Run: pnpm install --frozen-lockfile");
  console.error("Do not use npm install, yarn install, or npx pnpm.");
  console.error("======================================================================");
  console.error("");
  process.exit(1);
}

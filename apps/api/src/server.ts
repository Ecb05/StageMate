import { config } from "dotenv";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// server.ts is in apps/api/src, so go up three levels to the monorepo root.
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../../");
const envPath = resolve(projectRoot, ".env");
const envResult = config({ path: envPath });

if (envResult.error) {
  console.warn(`StageMate could not load root .env at ${envPath}:`, envResult.error.message);
}

// Import Clerk/Express application modules only after environment variables
// have been loaded. Clerk reads its keys while initializing its SDK.
const { createServer } = await import("./app.js");

for (const key of ["CLERK_PUBLISHABLE_KEY", "CLERK_SECRET_KEY"]) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}. Check the root .env file.`);
  }
}

const port = Number(process.env.PORT ?? 3001);
createServer().listen(port, () => {
  console.log(`StageMate API listening on http://localhost:${port}`);
});

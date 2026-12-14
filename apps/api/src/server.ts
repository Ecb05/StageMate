import { config } from "dotenv";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "./app.js";

// The API runs from apps/api, while the shared development .env lives
// at the monorepo root. Resolve it relative to this file, not process.cwd().
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../");
config({ path: resolve(projectRoot, ".env") });

const port = Number(process.env.PORT ?? 3001);
createServer().listen(port, () => {
  console.log(`StageMate API listening on http://localhost:${port}`);
});

import "dotenv/config";
import { createServer } from "./app.js";
const port=Number(process.env.PORT??3001);
createServer().listen(port,()=>console.log(`StageMate API listening on http://localhost:${port}`));

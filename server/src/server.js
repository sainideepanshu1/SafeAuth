import { env } from "./config/env.js";
import { connectDatabase } from "./config/db.js";
import app from "./app.js";

async function startServer() {
  await connectDatabase();

  app.listen(env.port, () => {
    console.log(`SafeAuth server running on port ${env.port} (${env.nodeEnv})`);
  });
}

startServer();

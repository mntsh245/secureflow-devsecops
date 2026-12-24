import { createApp } from "./app";
import { env } from "./config/env";
import { disconnectPrisma } from "./config/prisma";

const app = createApp();

const server = app.listen(env.BACKEND_PORT, () => {
  console.log(
    `[SecureFlow API] Listening on http://localhost:${env.BACKEND_PORT} (${env.NODE_ENV})`,
  );
});

async function shutdown(signal: string): Promise<void> {
  console.log(`[SecureFlow API] Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    await disconnectPrisma();
    process.exit(0);
  });
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

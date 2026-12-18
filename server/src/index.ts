// Server entry point: creates one HTTP server shared by Express and Socket.io.
import { createServer } from "node:http";
import { env } from "./config/env.js";
import { app } from "./app.js";
import { setupSockets } from "./sockets/index.js";
import { prisma } from "./utils/prisma.js";

const httpServer = createServer(app);
setupSockets(httpServer);

httpServer.listen(env.PORT, () => {
  console.log(`API running on http://localhost:${env.PORT} (health: /api/health)`);
});

// Close the database connection cleanly when the server stops
async function shutdown() {
  await prisma.$disconnect();
  httpServer.close(() => process.exit(0));
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

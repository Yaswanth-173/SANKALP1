import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { verifyEmailTransport } from './services/email.service.js';
import { startFileSweeper } from './services/projectFiles.js';

async function start() {
  // Connect first: the API should not accept traffic it cannot serve.
  await connectDB();

  const app = createApp();
  // Removes files nothing uses any more from Cloudinary (retries and never-attached uploads).
  startFileSweeper();
  const server = app.listen(env.PORT, () => {
    console.info(`[server] ${env.APP_NAME} v${env.APP_VERSION} (${env.NODE_ENV}) listening on port ${env.PORT}`);
    console.info(`[server] Health check: http://localhost:${env.PORT}/api/health`);
    verifyEmailTransport().then((r) => {
      if (r.ok) console.info(`[server] Email ready via ${r.provider} - verification codes go to users' inboxes.`);
      else if (!r.provider) console.warn('[server] Email is not configured - OTPs and invites are printed in this console (development only).');
      else console.error(`[server] Email (${r.provider}) is NOT working: ${r.reason}`);
    });
    if (!env.features.uploads) console.warn('[server] File uploads (Cloudinary) are not configured - upload endpoints answer 503 with a clear message.');
  });

  let shuttingDown = false;
  const shutdown = async (signal, exitCode = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.info(`[server] ${signal} received - shutting down gracefully`);
    const force = setTimeout(() => process.exit(1), 10_000);
    force.unref();
    server.close(async () => {
      await disconnectDB().catch(() => {});
      process.exit(exitCode);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    console.error('[server] Unhandled promise rejection:', reason);
    shutdown('unhandledRejection', 1);
  });
}

start().catch(() => {
  console.error('[server] Startup aborted.');
  process.exit(1);
});

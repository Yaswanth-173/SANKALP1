import { env } from '../config/env.js';
import { getDbHealth } from '../config/db.js';

/**
 * GET /api/health
 * Liveness + database readiness. Returns 503 when MongoDB is unreachable so
 * Render's health check can restart an unhealthy instance.
 */
export async function getHealth(req, res) {
  const database = await getDbHealth();
  const healthy = database.state === 'connected' && database.ok;

  res.status(healthy ? 200 : 503).json({
    success: healthy,
    message: healthy ? 'Sankalp API is healthy' : 'Sankalp API is running but the database is unavailable',
    data: {
      service: env.APP_NAME,
      version: env.APP_VERSION,
      environment: env.NODE_ENV,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      database,
      integrations: {
        email: env.features.email ? 'configured' : 'not configured',
        emailProvider: env.emailProvider,
        fileUploads: env.features.uploads ? 'configured' : 'not configured',
      },
    },
  });
}

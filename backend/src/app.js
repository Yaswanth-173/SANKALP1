import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { sanitizeRequest } from './middleware/sanitize.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { ApiError } from './utils/ApiError.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  // "simple" parser never builds nested objects from ?a[b]=c, closing a
  // common NoSQL-injection vector at the parsing stage.
  app.set('query parser', 'simple');
  // Render terminates TLS in front of the app (1 hop by default, TRUST_PROXY to
  // change it); needed for correct client IPs in rate limiting and secure cookies.
  if (env.isProd) app.set('trust proxy', env.TRUST_PROXY);

  app.use(helmet());

  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin / server-to-server requests that send no Origin.
        if (!origin || env.clientOrigins.includes(origin)) return callback(null, true);
        return callback(ApiError.forbidden('This origin is not allowed to access the Sankalp API'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    }),
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(cookieParser());
  app.use(sanitizeRequest);

  if (!env.isProd && env.NODE_ENV !== 'test') app.use(morgan('dev'));
  else if (env.isProd) app.use(morgan('combined'));

  app.get('/', (req, res) => {
    res.json({
      success: true,
      message: 'Sankalp API - Build Smarter, Live Better.',
      data: { health: '/api/health', version: env.APP_VERSION },
    });
  });

  app.use('/api', apiRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

import mongoose from 'mongoose';
import { env } from './env.js';

export const DEFAULT_DB_NAME = 'sankalp_dev';

// Only fields declared in a schema may be used in query filters.
mongoose.set('strictQuery', true);

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Database name from the connection string path, falling back to `sankalp_dev`
 * so a URI without a path never silently writes into Atlas' default `test` DB.
 */
export function resolveDbName(uri) {
  try {
    const name = decodeURIComponent(new URL(uri).pathname.replace(/^\//, ''));
    return name || DEFAULT_DB_NAME;
  } catch {
    return DEFAULT_DB_NAME;
  }
}

/** Turn common Atlas failures into an actionable hint (never echoes the URI). */
function connectionHint(err) {
  const msg = String(err?.message || '');
  if (/bad auth|authentication failed/i.test(msg)) {
    return 'Authentication failed - check the username/password in MONGODB_URI (URL-encode special characters).';
  }
  if (/querySrv|ENOTFOUND|EAI_AGAIN/i.test(msg)) {
    return 'Cluster host could not be resolved - check the host in MONGODB_URI and your internet/DNS.';
  }
  if (/whitelist|IP.*access|Could not connect to any servers|ServerSelection/i.test(msg)) {
    return 'Server not reachable - add your current IP in Atlas > Network Access, and check firewalls/VPNs.';
  }
  return 'See the error above.';
}

let listenersAttached = false;

function attachListeners() {
  if (listenersAttached) return;
  listenersAttached = true;
  const conn = mongoose.connection;
  conn.on('disconnected', () => console.warn('[db] MongoDB disconnected'));
  conn.on('reconnected', () => console.info('[db] MongoDB reconnected'));
  conn.on('error', (err) => console.error('[db] MongoDB error:', err.message));
}

export async function connectDB() {
  attachListeners();
  const dbName = resolveDbName(env.MONGODB_URI);
  try {
    await mongoose.connect(env.MONGODB_URI, {
      dbName,
      serverSelectionTimeoutMS: 10_000,
      maxPoolSize: 10,
    });
  } catch (err) {
    console.error(`[db] Could not connect to MongoDB: ${err.message}`);
    console.error(`[db] Hint: ${connectionHint(err)}`);
    throw err;
  }
  const { host, name } = mongoose.connection;
  console.info(`[db] Connected to MongoDB Atlas - host: ${host}, database: ${name}`);
  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.info('[db] MongoDB connection closed');
  }
}

/** Live database status for the health endpoint. */
export async function getDbHealth() {
  const conn = mongoose.connection;
  const state = READY_STATES[conn.readyState] ?? 'unknown';
  const result = { state, name: conn.name ?? null, ok: false, latencyMs: null };

  if (conn.readyState !== 1) return result;

  const start = performance.now();
  try {
    await conn.db.command({ ping: 1 });
    result.ok = true;
    result.latencyMs = Math.round(performance.now() - start);
  } catch (err) {
    result.error = 'Ping failed';
    console.error('[db] Health ping failed:', err.message);
  }
  return result;
}

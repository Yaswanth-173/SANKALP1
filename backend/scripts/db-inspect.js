/**
 * READ-ONLY inventory of the whole Atlas cluster.
 *   npm run db:inspect
 *
 * Lists every database and collection with document counts and one sample
 * document each. Secrets (passwords, hashes, OTPs, tokens) are masked.
 * Performs no writes of any kind.
 */
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../src/config/db.js';

const SECRET_KEY = /pass|hash|otp|token|secret|salt|api.?key/i;
const SYSTEM_DBS = new Set(['admin', 'local', 'config']);

function redact(value, depth = 0) {
  if (depth > 6) return '[nested]';
  if (Array.isArray(value)) {
    const items = value.slice(0, 3).map((v) => redact(v, depth + 1));
    if (value.length > 3) items.push(`... ${value.length - 3} more`);
    return items;
  }
  if (value instanceof mongoose.Types.ObjectId) return `ObjectId(${value})`;
  if (value instanceof Date) return value.toISOString();
  if (value && typeof value === 'object' && value._bsontype) return String(value);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = SECRET_KEY.test(k) && v != null ? '[hidden]' : redact(v, depth + 1);
    }
    return out;
  }
  if (typeof value === 'string' && value.length > 120) return `${value.slice(0, 117)}...`;
  return value;
}

async function main() {
  const conn = await connectDB();
  const client = conn.getClient();
  const { databases } = await client.db().admin().listDatabases({ nameOnly: false });

  console.log(`\nCluster: ${conn.host}\nDatabases: ${databases.length}\n`);

  for (const dbInfo of databases) {
    const isSystem = SYSTEM_DBS.has(dbInfo.name);
    console.log(`=== Database: ${dbInfo.name}${isSystem ? ' (system)' : ''} - ${(dbInfo.sizeOnDisk / 1024).toFixed(1)} KB on disk`);
    if (isSystem) continue;

    const db = client.db(dbInfo.name);
    const collections = await db.listCollections({}, { nameOnly: true }).toArray();
    if (!collections.length) console.log('    (no collections)');

    for (const { name } of collections.sort((a, b) => a.name.localeCompare(b.name))) {
      const coll = db.collection(name);
      const count = await coll.estimatedDocumentCount();
      console.log(`  - ${name}: ${count} document(s)`);
      if (count > 0) {
        const sample = await coll.findOne({});
        const fields = Object.keys(sample ?? {});
        console.log(`    fields: ${fields.join(', ')}`);
        console.log(`    sample: ${JSON.stringify(redact(sample))}`);
      }
    }
    console.log('');
  }
}

main()
  .catch((err) => {
    console.error('Inspection failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());

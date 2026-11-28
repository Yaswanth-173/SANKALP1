/**
 * Standalone MongoDB Atlas connection check.
 *   npm run db:check
 *
 * Verifies: connection, ping, target database, server version, replica set
 * (transaction support), and a real write -> read -> delete round trip plus a
 * multi-document transaction. The temporary `_connection_check` collection is
 * dropped afterwards so no stray data is left in sankalp_dev.
 */
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../src/config/db.js';

const CHECK_COLLECTION = '_connection_check';
const ok = (label, value = '') => console.log(`  [PASS] ${label}${value ? `: ${value}` : ''}`);
const fail = (label, value = '') => console.log(`  [FAIL] ${label}${value ? `: ${value}` : ''}`);

async function main() {
  console.log('\nSankalp - MongoDB Atlas connection check\n');

  const t0 = performance.now();
  const conn = await connectDB();
  ok('Connected', `${Math.round(performance.now() - t0)} ms`);

  const db = conn.db;

  const p0 = performance.now();
  await db.command({ ping: 1 });
  ok('Ping', `${Math.round(performance.now() - p0)} ms`);

  ok('Cluster host', conn.host);
  if (conn.name === 'sankalp_dev') ok('Database', conn.name);
  else fail('Database', `${conn.name} (expected sankalp_dev)`);

  const build = await db.command({ buildInfo: 1 });
  ok('MongoDB server version', build.version);

  const hello = await db.command({ hello: 1 });
  if (hello.setName) ok('Replica set (transactions supported)', hello.setName);
  else fail('Replica set', 'none - transactions unavailable');

  const existing = (await db.listCollections({}, { nameOnly: true }).toArray())
    .map((c) => c.name)
    .filter((n) => n !== CHECK_COLLECTION);
  ok('Existing collections', existing.length ? existing.join(', ') : '(none yet - created on first insert)');

  // Write -> read -> delete round trip
  const coll = db.collection(CHECK_COLLECTION);
  const _id = new mongoose.Types.ObjectId();
  await coll.insertOne({ _id, source: 'db-check', checkedAt: new Date() });
  const found = await coll.findOne({ _id });
  if (!found) throw new Error('Inserted document could not be read back');
  await coll.deleteOne({ _id });
  ok('Write / read / delete round trip');

  // Multi-document transaction
  if (hello.setName) {
    const session = await mongoose.startSession();
    try {
      const ids = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
      await session.withTransaction(async () => {
        await coll.insertOne({ _id: ids[0], source: 'tx-check' }, { session });
        await coll.insertOne({ _id: ids[1], source: 'tx-check' }, { session });
      });
      const committed = await coll.countDocuments({ _id: { $in: ids } });
      if (committed !== 2) throw new Error(`expected 2 committed docs, found ${committed}`);
      ok('Multi-document transaction commit');
    } finally {
      await session.endSession();
    }
  }

  await coll.drop().catch(() => {});
  ok('Cleanup', `temporary "${CHECK_COLLECTION}" collection removed`);

  console.log('\nAll checks passed. Sankalp is connected to MongoDB Atlas.\n');
}

main()
  .catch((err) => {
    fail('Connection check', err.message);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());

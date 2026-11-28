/**
 * Loads reference + clearly labelled SAMPLE data into the configured database.
 *   npm run seed
 *
 * Idempotent: safe to re-run (upserts by stable keys). It never touches user
 * accounts, projects, orders or anything a person created.
 *  - Budget categories (the 6 defaults the budget planner uses)
 *  - Material categories + product catalog
 *  - Sample suppliers (fictional, generic names, sample prices, unknown stock)
 *  - Sample contractor directory from src/data/contractors_seed.csv (no ratings)
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { BUDGET_CATEGORIES, CATALOG, CITY_COORDS, MIN_ORDER_BY_UNIT, SAMPLE_STORES } from '../src/data/catalog.js';
import { ContractorCompany, ContractorMember } from '../src/models/contractor.js';
import { Material, MaterialCategory, MaterialPrice, Supplier, SupplierMaterial } from '../src/models/marketplace.js';
import { BudgetCategory } from '../src/models/project.js';

const here = path.dirname(fileURLToPath(import.meta.url));

function parseCsv(text) {
  const [header, ...lines] = text.trim().split(/\r?\n/);
  const keys = header.split(',').map((h) => h.trim());
  return lines.map((line) => Object.fromEntries(line.split(',').map((v, i) => [keys[i], v.trim()])));
}

async function seedBudgetCategories() {
  for (const [i, name] of BUDGET_CATEGORIES.entries()) {
    await BudgetCategory.updateOne({ name }, { $setOnInsert: { name, sortOrder: i, isActive: true } }, { upsert: true });
  }
  return BUDGET_CATEGORIES.length;
}

async function seedCatalog() {
  const categoryIds = new Map();
  for (const [i, name] of Object.keys(CATALOG).entries()) {
    const cat = await MaterialCategory.findOneAndUpdate(
      { name, parentCategory: null },
      { $set: { sortOrder: i, isActive: true } },
      { upsert: true, returnDocument: 'after' },
    );
    categoryIds.set(name, cat._id);
  }

  const materialIds = new Map();
  for (const [category, products] of Object.entries(CATALOG)) {
    for (const p of products) {
      const doc = await Material.findOneAndUpdate(
        { name: p.name },
        {
          $set: {
            category: categoryIds.get(category),
            brand: p.brand ?? null,
            grade: p.grade ?? null,
            unit: p.unit,
            imageUrl: p.imageUrl ?? null,
            imageSource: p.imageSource ?? null,
            searchKeywords: [category, p.brand, p.grade, p.name].filter(Boolean).join(' '),
            active: true,
          },
        },
        { upsert: true, returnDocument: 'after' },
      );
      materialIds.set(p.name, doc._id);
    }
  }
  return { categories: categoryIds.size, materials: materialIds.size, materialIds };
}

async function seedSampleSuppliers(materialIds) {
  let suppliers = 0;
  let listings = 0;
  for (const [category, city] of SAMPLE_STORES) {
    const [state, lat, lng] = CITY_COORDS[city];
    const businessName = `Sample ${category} Store - ${city}`;
    const supplier = await Supplier.findOneAndUpdate(
      { businessName, source: 'sample' },
      {
        $set: {
          supplierType: category,
          description: 'Sample listing for demonstrating Sankalp. Not a real business - prices are illustrative and not live.',
          verificationStatus: 'pending',
          deliveryAvailable: false,
          location: { city, state, geo: { type: 'Point', coordinates: [lng, lat] } },
        },
        $setOnInsert: { source: 'sample', rating: null, reviewCount: 0 },
      },
      { upsert: true, returnDocument: 'after' },
    );
    suppliers += 1;

    for (const p of CATALOG[category]) {
      const now = new Date();
      const listing = await SupplierMaterial.findOneAndUpdate(
        { supplier: supplier._id, material: materialIds.get(p.name) },
        {
          $set: {
            brand: p.brand ?? null,
            productName: p.name,
            grade: p.grade ?? null,
            unit: p.unit,
            minimumOrderQuantity: MIN_ORDER_BY_UNIT[p.unit] ?? 1,
            available: true,
            inventory: { quantity: null, stockStatus: 'UNKNOWN', lastUpdatedAt: null, source: 'sample', verified: false },
            price: { price: p.price, currency: 'INR', unit: p.unit, minimumQuantity: 1, gstIncluded: true, updatedAt: now, source: 'sample', verified: false },
          },
        },
        { upsert: true, returnDocument: 'after' },
      );
      await MaterialPrice.updateOne(
        { supplierMaterial: listing._id, source: 'sample', validUntil: null },
        { $set: { price: p.price, unit: p.unit, verified: false }, $setOnInsert: { validFrom: now } },
        { upsert: true },
      );
      listings += 1;
    }
  }
  return { suppliers, listings };
}

async function seedContractors() {
  const rows = parseCsv(readFileSync(path.join(here, '../src/data/contractors_seed.csv'), 'utf8'));
  const companies = new Map();
  for (const r of rows) {
    if (!companies.has(r.contractor_id)) {
      const doc = await ContractorCompany.findOneAndUpdate(
        { code: r.contractor_id },
        { $set: { name: r.contractor_name, category: r.category, teamSize: Number(r.team_size) || 0, isSample: true } },
        { upsert: true, returnDocument: 'after' },
      );
      companies.set(r.contractor_id, doc._id);
    }
  }
  const ops = rows.map((r) => ({
    updateOne: {
      filter: { code: r.member_id },
      // Ratings in the CSV are fabricated, so they are deliberately not imported.
      update: {
        $set: {
          company: companies.get(r.contractor_id),
          name: r.member_name,
          role: r.role,
          experienceYears: Number(r.experience_years) || 0,
          availability: ['Available', 'Busy'].includes(r.availability) ? r.availability : 'Available',
          isSample: true,
        },
        $setOnInsert: { rating: null, user: null },
      },
      upsert: true,
    },
  }));
  await ContractorMember.bulkWrite(ops);
  return { companies: companies.size, members: rows.length };
}

async function main() {
  await connectDB();
  // Make sure unique/geo indexes exist before upserting.
  await Promise.all(mongoose.modelNames().map((n) => mongoose.model(n).init()));

  console.log('\nSeeding sankalp reference and sample data...');
  console.log(`  budget categories:  ${await seedBudgetCategories()}`);
  const catalog = await seedCatalog();
  console.log(`  material categories: ${catalog.categories}, materials: ${catalog.materials}`);
  const sample = await seedSampleSuppliers(catalog.materialIds);
  console.log(`  sample suppliers:   ${sample.suppliers} (${sample.listings} listings, sample prices, stock unknown)`);
  const contractors = await seedContractors();
  console.log(`  sample contractors: ${contractors.companies} companies, ${contractors.members} team members (no ratings)`);
  console.log('Done.\n');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());

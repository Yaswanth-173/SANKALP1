/**
 * Loads reference data into the configured database.
 *   npm run seed
 *
 * Idempotent: safe to re-run (upserts by stable keys). It never touches user
 * accounts, projects, orders or anything a person created.
 *  - Budget categories (the 6 defaults the budget planner uses)
 *  - Material categories + product catalog (no shops, prices or stock)
 *
 * It adds no contractors and no shops. Those come only from people who apply
 * on the website and are approved by the Sankalp team.
 */
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { BUDGET_CATEGORIES, CATALOG } from '../src/data/catalog.js';
import { Material, MaterialCategory } from '../src/models/marketplace.js';
import { BudgetCategory } from '../src/models/project.js';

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

  const materialIds = new Set();
  for (const [category, products] of Object.entries(CATALOG)) {
    for (const p of products) {
      await Material.findOneAndUpdate(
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
      materialIds.add(p.name);
    }
  }
  return { categories: categoryIds.size, materials: materialIds.size };
}

async function main() {
  await connectDB();
  // Make sure unique/geo indexes exist before upserting.
  await Promise.all(mongoose.modelNames().map((n) => mongoose.model(n).init()));

  console.log('\nSeeding sankalp reference data...');
  console.log(`  budget categories:  ${await seedBudgetCategories()}`);
  const catalog = await seedCatalog();
  console.log(`  material categories: ${catalog.categories}, materials: ${catalog.materials}`);
  console.log('Done.\n');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());

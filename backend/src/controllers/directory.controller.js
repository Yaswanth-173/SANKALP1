import { ContractorCompany, ContractorMember } from '../models/contractor.js';
import { BudgetCategory } from '../models/project.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';

/* ================= Contractor directory ================= */

/** GET /api/contractors - companies with their team roster and derived stats. */
export async function listContractors(req, res) {
  const [companies, members] = await Promise.all([
    ContractorCompany.find().sort({ code: 1 }),
    ContractorMember.find().sort({ code: 1 }),
  ]);
  const byCompany = new Map();
  for (const m of members) {
    const key = m.company.toString();
    if (!byCompany.has(key)) byCompany.set(key, []);
    byCompany.get(key).push(m);
  }

  const contractors = companies.map((c) => {
    const team = byCompany.get(c._id.toString()) ?? [];
    const ratings = team.map((m) => m.rating).filter((r) => r != null);
    const years = team.map((m) => m.experienceYears);
    return {
      id: c._id.toString(),
      name: c.name,
      category: c.category,
      teamSize: c.teamSize || team.length,
      isSample: c.isSample,
      avgRating: ratings.length ? Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)) : null,
      minExperience: years.length ? Math.min(...years) : null,
      maxExperience: years.length ? Math.max(...years) : null,
      availableCount: team.filter((m) => m.availability === 'Available').length,
      team: team.map((m) => m.toPublic()),
    };
  });
  sendSuccess(res, { data: { contractors } });
}

/* ================= Budget categories (admin-managed master list) ================= */

export async function listBudgetCategories(req, res) {
  const includeInactive = req.query.all === 'true' && req.user.role === 'admin';
  const categories = await BudgetCategory.find(includeInactive ? {} : { isActive: true }).sort({ sortOrder: 1, name: 1 });
  sendSuccess(res, { data: { categories: categories.map((c) => c.toPublic()) } });
}

export async function createBudgetCategory(req, res) {
  const last = await BudgetCategory.findOne().sort({ sortOrder: -1 });
  const category = await BudgetCategory.create({
    name: req.body.name,
    description: req.body.description,
    parentCategory: req.body.parentCategoryId ?? null,
    sortOrder: (last?.sortOrder ?? -1) + 1,
  });
  sendSuccess(res, { status: 201, message: 'Category added', data: { category: category.toPublic() } });
}

export async function updateBudgetCategory(req, res) {
  const category = await BudgetCategory.findById(req.params.id);
  if (!category) throw ApiError.notFound('Category not found');
  category.set({ name: req.body.name, description: req.body.description ?? null, parentCategory: req.body.parentCategoryId ?? null });
  await category.save();
  sendSuccess(res, { message: 'Category updated', data: { category: category.toPublic() } });
}

export async function toggleBudgetCategory(req, res) {
  const category = await BudgetCategory.findByIdAndUpdate(req.params.id, { $set: { isActive: req.body.isActive } }, { returnDocument: 'after' });
  if (!category) throw ApiError.notFound('Category not found');
  sendSuccess(res, { message: category.isActive ? 'Category enabled' : 'Category disabled', data: { category: category.toPublic() } });
}

export async function reorderBudgetCategories(req, res) {
  await BudgetCategory.bulkWrite(
    req.body.orderedIds.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { sortOrder: i } } } })),
  );
  const categories = await BudgetCategory.find().sort({ sortOrder: 1, name: 1 });
  sendSuccess(res, { message: 'Order saved', data: { categories: categories.map((c) => c.toPublic()) } });
}

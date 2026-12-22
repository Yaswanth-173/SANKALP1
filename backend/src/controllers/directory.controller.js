import { ContractorCompany, ContractorMember } from '../models/contractor.js';
import { photosOf } from '../services/userFiles.js';
import { BudgetCategory } from '../models/project.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';

/* ================= Contractor directory ================= */

/**
 * GET /api/contractors - the contractors homeowners can choose from.
 *
 * Only people who applied as contractors, were approved by the Sankalp team
 * (so they have a CT- ID) and whose account is still active. Sample rows
 * from old seed data are never shown.
 */
export async function listContractors(req, res) {
  const members = await ContractorMember.find({ isSample: { $ne: true }, user: { $ne: null } })
    .populate('user', 'role isActive approval.status partnerId avatarUrl partnerProfile.portfolio')
    .populate('company')
    .sort({ name: 1 });

  const live = members.filter(
    (m) =>
      m.user?.role === 'contractor' &&
      m.user.isActive !== false &&
      m.user.approval?.status === 'approved' &&
      m.company &&
      !m.company.isSample,
  );

  const byCompany = new Map();
  for (const m of live) {
    const key = m.company._id.toString();
    if (!byCompany.has(key)) byCompany.set(key, { company: m.company, team: [] });
    byCompany.get(key).team.push(m);
  }

  const contractors = [...byCompany.values()].map(({ company: c, team }) => {
    const ratings = team.map((m) => m.rating).filter((r) => r != null);
    const years = team.map((m) => m.experienceYears);
    return {
      id: c._id.toString(),
      name: c.name,
      // The kind of work chosen on the application (CONTRACTOR_TRADES).
      category: c.category,
      teamSize: team.length,
      isSample: false,
      avgRating: ratings.length ? Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)) : null,
      minExperience: years.length ? Math.min(...years) : null,
      maxExperience: years.length ? Math.max(...years) : null,
      availableCount: team.filter((m) => m.availability === 'Available').length,
      team: team.map((m) => ({
        ...m.toPublic(),
        partnerId: m.user.partnerId ?? m.code,
        companyName: c.name,
        trade: c.category,
        avatarUrl: m.user.avatarUrl ?? null,
        photos: photosOf(m.user),
      })),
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

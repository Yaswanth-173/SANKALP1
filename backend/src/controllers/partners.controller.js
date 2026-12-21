import { Supplier } from '../models/marketplace.js';
import { User } from '../models/User.js';
import { partnerCard } from '../services/partner.service.js';
import { ApiError } from '../utils/ApiError.js';
import { getPagination, paginationMeta, sendSuccess } from '../utils/apiResponse.js';

/**
 * GET /api/partners?type&q&city&page&limit - approved, active supervisors,
 * contractors and material suppliers, for homeowners to browse and add to
 * their projects. Contact details stay private; working together happens
 * inside a project (or through a supplier's listing and orders).
 */
export async function listPartners(req, res) {
  const pg = getPagination(req.query, { defaultLimit: 24, maxLimit: 60 });
  const filter = { role: req.query.type, 'approval.status': 'approved', partnerId: { $type: 'string' }, isActive: true };
  if (req.query.city) filter['partnerProfile.city'] = req.query.city;
  if (req.query.q) {
    const rx = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { fullName: rx },
      { partnerId: rx },
      { 'partnerProfile.companyName': rx },
      { 'partnerProfile.trade': rx },
      { 'partnerProfile.city': rx },
      { 'partnerProfile.business.name': rx },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ 'approval.reviewedAt': -1 }).skip(pg.skip).limit(pg.limit),
    User.countDocuments(filter),
  ]);

  // Suppliers link to their listing (materials, prices, reviews); a disabled listing is left out.
  let listings = new Map();
  if (req.query.type === 'supplier' && users.length) {
    const docs = await Supplier.find({ user: { $in: users.map((u) => u._id) } }, { user: 1, businessName: 1, verificationStatus: 1, deliveryAvailable: 1 }).lean();
    listings = new Map(docs.map((d) => [d.user.toString(), d]));
  }

  const partners = users
    .map((u) => {
      if (u.role !== 'supplier') return partnerCard(u);
      const listing = listings.get(u._id.toString());
      if (!listing || listing.verificationStatus === 'disabled') return null;
      return partnerCard(u, { supplierId: listing._id.toString(), businessName: listing.businessName, deliveryAvailable: Boolean(listing.deliveryAvailable) });
    })
    .filter(Boolean);
  sendSuccess(res, { data: { partners }, meta: paginationMeta(pg, total) });
}

/** GET /api/partners/by-id/:partnerId - look one up before adding them to a project. */
export async function getPartnerById(req, res) {
  const user = await User.findOne({ partnerId: req.params.partnerId, 'approval.status': 'approved', isActive: true });
  if (!user) throw ApiError.notFound(`No approved partner has the Sankalp ID ${req.params.partnerId}`);
  sendSuccess(res, { data: { partner: partnerCard(user) } });
}

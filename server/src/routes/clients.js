const { Client, Project } = require('../models');
const { crud } = require('../utils/crud');
const { ApiError } = require('../utils/helpers');

module.exports = crud(Client, {
  label: 'Client',
  searchFields: ['name', 'contactName', 'email', 'industry'],
  sort: 'name',
  roles: { create: ['admin', 'manager'], update: ['admin', 'manager'], remove: ['admin'] },
  allowed: ['name', 'industry', 'contactName', 'email', 'phone'],
  async decorate(req, rows) {
    const counts = await Project.aggregate([
      { $match: { companyId: req.companyId, client: { $in: rows.map((r) => r._id) } } },
      { $group: { _id: '$client', n: { $sum: 1 } } },
    ]);
    const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
    rows.forEach((r) => { r.projectCount = map[String(r._id)] || 0; });
  },
  async canDelete(req, doc) {
    if (await Project.exists({ companyId: req.companyId, client: doc._id })) throw new ApiError(400, 'This client has projects and cannot be deleted');
    return true;
  },
});

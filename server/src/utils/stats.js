const { Task } = require('../models');

/** progress % per project, computed from real task records */
async function progressFor(companyId, projectIds) {
  const agg = await Task.aggregate([
    { $match: { companyId, project: { $in: projectIds } } },
    { $group: { _id: '$project', total: { $sum: 1 }, done: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } } } },
  ]);
  return Object.fromEntries(agg.map((a) => [String(a._id), { total: a.total, done: a.done, progress: a.total ? Math.round((a.done / a.total) * 100) : 0 }]));
}
const countBy = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.n]));
module.exports = { progressFor, countBy };

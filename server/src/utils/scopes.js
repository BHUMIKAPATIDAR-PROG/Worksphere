const { Project, User } = require('../models');

/** Ids of projects the current user manages or belongs to. Cached on the request. */
async function myProjectIds(req) {
  if (!req._myProjects) {
    req._myProjects = await Project.find({
      companyId: req.companyId,
      $or: [{ manager: req.user._id }, { members: req.user._id }],
    }).distinct('_id');
  }
  return req._myProjects;
}

/**
 * Users whose data the current user may see in HR-type modules.
 * admin -> everyone in the company, manager -> self + direct reports + members of projects they manage, employee -> self.
 * Returns null for "everyone" so callers can skip the filter.
 */
async function teamUserIds(req) {
  if (req._team !== undefined) return req._team;
  const { role, _id } = req.user;
  if (role === 'admin') req._team = null;
  else if (role === 'manager') {
    const reportees = await User.find({ companyId: req.companyId, reportingManager: _id }).distinct('_id');
    const managed = await Project.find({ companyId: req.companyId, manager: _id }).select('members').lean();
    const members = managed.flatMap((p) => p.members);
    req._team = [...new Set([String(_id), ...reportees.map(String), ...members.map(String)])];
  } else req._team = [String(_id)];
  return req._team;
}
const userScope = async (req, field = 'user') => {
  const team = await teamUserIds(req);
  return team ? { [field]: { $in: team } } : null;
};
module.exports = { myProjectIds, teamUserIds, userScope };

// Shared project / task visibility rules (also used by global search)
const projectScope = (req) => (req.user.role === 'admin' ? null : { $or: [{ manager: req.user._id }, { members: req.user._id }] });
async function taskScope(req) {
  if (req.user.role === 'admin') return null;
  const ids = await myProjectIds(req);
  if (req.user.role === 'manager') return { project: { $in: ids } };
  return { $or: [{ assignee: req.user._id }, { project: { $in: ids } }] };
}
module.exports.projectScope = projectScope;
module.exports.taskScope = taskScope;

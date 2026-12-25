const { authorize } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('./helpers');
const { logActivity } = require('./activity');
const { notify } = require('./notify');
const { teamUserIds } = require('./scopes');

/**
 * Adds PUT /:id/review (approve / reject workflow) to a router.
 * Used by Leaves, Timesheets and Expenses so approval rules are identical everywhere:
 *  - only admin/manager can review
 *  - managers can only review their own team
 *  - only pending items can be reviewed
 *  - you cannot review your own request (admins excepted)
 */
function addReviewRoute(router, Model, { label, pending, approvedText, beforeApprove, afterReview }) {
  router.put(
    '/:id/review',
    authorize('admin', 'manager'),
    asyncHandler(async (req, res) => {
      const { status, note } = req.body;
      if (!['Approved', 'Rejected'].includes(status)) throw new ApiError(400, 'Status must be Approved or Rejected');
      const doc = await Model.findOne({ _id: req.params.id, companyId: req.companyId });
      if (!doc) throw new ApiError(404, `${label} not found`);
      const team = await teamUserIds(req);
      if (team && !team.includes(String(doc.user))) throw new ApiError(403, 'This request does not belong to your team');
      if (String(doc.user) === String(req.user._id) && req.user.role !== 'admin') throw new ApiError(403, 'You cannot review your own request');
      if (doc.status !== pending) throw new ApiError(400, `This ${label.toLowerCase()} is already ${doc.status.toLowerCase()}`);
      if (status === 'Approved' && beforeApprove) await beforeApprove(req, doc);
      doc.status = status;
      doc.reviewedBy = req.user._id;
      if (doc.reviewNote !== undefined || Model.schema.path('reviewNote')) doc.reviewNote = note || '';
      await doc.save();
      await logActivity(req, status === 'Approved' ? 'approve' : 'reject', label, doc._id, `${req.user.name} ${status.toLowerCase()} a ${label.toLowerCase()}`);
      await notify(
        req.companyId,
        [doc.user],
        { title: `${label} ${status.toLowerCase()}`, message: `${req.user.name} ${status.toLowerCase()} your ${label.toLowerCase()}${note ? `: ${note}` : ''}`, type: status === 'Approved' ? 'success' : 'warning', link: `/${label.toLowerCase()}s` },
        req.user._id,
        !!req.user.isDemo
      );
      if (afterReview) await afterReview(req, doc);
      await doc.populate('user', 'name empId avatarColor designation');
      res.json(doc);
    })
  );
}
module.exports = { addReviewRoute };

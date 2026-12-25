const express = require('express');
const path = require('path');
const multer = require('multer');
const { Document, Project, Task } = require('../models');
const { crud, ALL } = require('../utils/crud');
const { ApiError, asyncHandler, USER_FIELDS } = require('../utils/helpers');
const { myProjectIds } = require('../utils/scopes');
const { logActivity } = require('../utils/activity');
const { saveBuffer, openStream, removeFile } = require('../utils/storage');

const ALLOWED_EXT = ['.pdf', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.csv', '.md', '.zip'];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_EXT.includes(path.extname(file.originalname).toLowerCase())) return cb(new ApiError(400, 'This file type is not allowed'));
    cb(null, true);
  },
});

const router = express.Router();
const canEdit = (req, d) => req.user.role === 'admin' || String(d.uploadedBy) === String(req.user._id);

// Permission-based visibility: admin sees all; others see what is shared with their role and their projects
async function docScope(req) {
  if (req.user.role === 'admin') return null;
  const ids = await myProjectIds(req);
  const vis = req.user.role === 'manager' ? ['all', 'managers'] : ['all'];
  return { $or: [{ uploadedBy: req.user._id }, { visibility: { $in: vis }, $or: [{ project: null }, { project: { $in: ids } }] }] };
}

// Upload (multipart/form-data: file + title, category, visibility, project, description)
router.post('/', upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Please choose a file to upload');
  const { title, description, category, visibility, project, task } = req.body;
  if (!String(title || '').trim()) throw new ApiError(400, 'Title is required');
  const data = { title: title.trim(), description: description || '', category: category || 'Shared', visibility: visibility || 'all', project: project || null };
  if (task) { // task attachment: the task must belong to this company and be visible to the uploader; it fixes the project
    const t = await Task.findOne({ _id: task, companyId: req.companyId }).select('project assignee').lean();
    if (!t) throw new ApiError(400, 'Invalid task');
    if (req.user.role !== 'admin' && !(await myProjectIds(req)).map(String).includes(String(t.project)) && String(t.assignee) !== String(req.user._id)) throw new ApiError(403, 'You can only attach files to tasks you can access');
    data.task = t._id; data.project = t.project; data.category = 'Project'; data.visibility = 'all';
  }
  if (!['Policy', 'Handbook', 'Project', 'Shared', 'Finance'].includes(data.category)) throw new ApiError(400, 'Invalid category');
  if (!['all', 'managers', 'admin'].includes(data.visibility)) throw new ApiError(400, 'Invalid visibility');
  if (data.project && !data.task) {
    if (!(await Project.exists({ _id: data.project, companyId: req.companyId }))) throw new ApiError(400, 'Invalid project');
    if (req.user.role !== 'admin' && !(await myProjectIds(req)).map(String).includes(String(data.project))) throw new ApiError(403, 'You can only upload to your own projects');
  }
  if (req.user.role === 'employee') {
    if (['Policy', 'Handbook', 'Finance'].includes(data.category)) throw new ApiError(403, 'Employees cannot upload company policy documents');
    data.visibility = 'all';
  }
  const originalName = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
  const fileId = await saveBuffer(req.file.buffer, originalName, { companyId: String(req.companyId) });
  const doc = await Document.create({
    ...data, companyId: req.companyId, fileId, originalName, mimetype: req.file.mimetype, size: req.file.size,
    uploadedBy: req.user._id, isDemo: !!req.user.isDemo,
  });
  await logActivity(req, 'upload', 'Document', doc._id, `${req.user.name} uploaded "${doc.title}"`);
  await doc.populate('uploadedBy', USER_FIELDS);
  res.status(201).json(doc);
}));

// Authenticated + tenant-checked + permission-checked download (files are never served from a public URL)
router.get('/:id/download', asyncHandler(async (req, res) => {
  const scope = await docScope(req);
  const doc = await Document.findOne({ $and: [{ companyId: req.companyId }, ...(scope ? [scope] : []), { _id: req.params.id }] }).lean();
  if (!doc || !doc.fileId) throw new ApiError(404, 'Document not found');
  res.setHeader('Content-Type', doc.mimetype || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(doc.originalName || doc.title)}`);
  res.setHeader('Content-Length', doc.size);
  const stream = openStream(doc.fileId);
  stream.on('error', () => { if (!res.headersSent) res.status(404).json({ message: 'File is missing on the server' }); else res.end(); });
  stream.pipe(res);
}));

router.use('/', crud(Document, {
  label: 'Document',
  titleField: 'title',
  searchFields: ['title', 'description', 'originalName'],
  filterFields: ['category', 'project', 'visibility', 'task'],
  populate: [{ path: 'uploadedBy', select: USER_FIELDS }, { path: 'project', select: 'name code' }],
  roles: { create: [], update: ALL, remove: ALL },
  allowed: ['title', 'description', 'category', 'visibility'],
  scope: docScope,
  canModify: canEdit,
  canDelete: canEdit,
  async beforeUpdate(req, data) {
    if (req.user.role === 'employee') { delete data.visibility; if (['Policy', 'Handbook', 'Finance'].includes(data.category)) delete data.category; }
  },
  async afterDelete(req, doc) { await removeFile(doc.fileId); },
}));
module.exports = router;

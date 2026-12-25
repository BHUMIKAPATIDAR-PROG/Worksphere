const express = require('express');
const mongoose = require('mongoose');
const { authorize } = require('../middleware/auth');
const { ApiError, asyncHandler, escapeRegex, pick } = require('./helpers');
const { logActivity } = require('./activity');

const ALL = ['admin', 'manager', 'employee'];
const STAFF = ['admin', 'manager'];

/**
 * Generic, TENANT-SAFE CRUD router factory.
 * - every query is forced to { companyId: req.companyId } (taken from the logged-in user, never from the client)
 * - body fields are whitelisted, companyId in a body is ignored
 * - referenced ids (project, assignee, ...) are verified to belong to the same company
 * - list endpoint supports pagination, search (q), filters, sorting, date ranges
 */
function crud(Model, options = {}) {
  const o = {
    label: Model.modelName,
    titleField: 'name',
    searchFields: [],
    filterFields: [],
    dateField: 'createdAt',
    populate: [],
    sort: '-createdAt',
    roles: {},
    scope: null,
    allowed: [],
    allowedUpdate: null,
    refs: {},
    defaults: null,
    beforeCreate: null,
    beforeUpdate: null,
    afterCreate: null,
    afterUpdate: null,
    afterDelete: null,
    canModify: null,
    canDelete: null,
    extraFilters: null, // (req) => array of extra mongo conditions
    decorate: null, // async (req, plainObjects[]) => adds computed fields
    log: true,
    ...options,
  };
  const roles = { list: ALL, read: ALL, create: STAFF, update: STAFF, remove: ['admin'], ...o.roles };
  const router = express.Router();
  const titleOf = (doc) => doc[o.titleField] || doc.title || doc.name || String(doc._id);

  const baseFilter = async (req) => {
    const and = [{ companyId: new mongoose.Types.ObjectId(String(req.companyId)) }];
    if (o.scope) {
      const s = await o.scope(req);
      if (s) and.push(s);
    }
    return and;
  };
  const toPlain = async (req, doc) => {
    const obj = doc.toObject ? doc.toObject() : doc;
    if (o.decorate) await o.decorate(req, [obj]);
    return obj;
  };

  const sanitize = (body, fields) => {
    const data = pick(body, fields);
    Object.keys(o.refs).forEach((f) => {
      if (data[f] === '') data[f] = null;
    });
    return data;
  };

  async function checkRefs(req, data) {
    for (const [field, RefModel] of Object.entries(o.refs)) {
      const v = data[field];
      if (v === undefined || v === null || v === '') continue;
      const ids = [...new Set((Array.isArray(v) ? v : [v]).map(String))];
      if (ids.some((id) => !mongoose.isValidObjectId(id))) throw new ApiError(400, `Invalid ${field}`);
      const n = await RefModel.countDocuments({ _id: { $in: ids }, companyId: req.companyId });
      if (n !== ids.length) throw new ApiError(400, `Invalid ${field}: not found in your company`);
    }
  }

  const findOneScoped = async (req, id) => {
    if (!mongoose.isValidObjectId(id)) throw new ApiError(404, `${o.label} not found`);
    const doc = await Model.findOne({ $and: [...(await baseFilter(req)), { _id: id }] });
    if (!doc) throw new ApiError(404, `${o.label} not found`);
    return doc;
  };

  // ---------- LIST ----------
  router.get(
    '/',
    authorize(...roles.list),
    asyncHandler(async (req, res) => {
      const and = await baseFilter(req);
      const { q, sort, from, to } = req.query;
      const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
      const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 500);

      if (q && o.searchFields.length) {
        const rx = new RegExp(escapeRegex(String(q).slice(0, 80)), 'i');
        and.push({ $or: o.searchFields.map((f) => ({ [f]: rx })) });
      }
      o.filterFields.forEach((f) => {
        let v = req.query[f];
        if (v === undefined || v === '' || v === 'all') return;
        if (v === 'me') v = String(req.user._id);
        if (v === 'none') return and.push({ [f]: null });
        if (typeof v === 'string' && v.includes(',')) and.push({ [f]: { $in: v.split(',') } });
        else if (typeof v === 'string') and.push({ [f]: v });
      });
      if (from || to) {
        const range = {};
        if (from && !isNaN(new Date(from))) range.$gte = new Date(from);
        if (to && !isNaN(new Date(to))) range.$lte = new Date(to);
        and.push({ [o.dateField]: range });
      }
      if (o.extraFilters) (await o.extraFilters(req)).forEach((c) => and.push(c));
      const filter = { $and: and };
      const sortBy = typeof sort === 'string' && /^-?[a-zA-Z.]+$/.test(sort) ? sort : o.sort;
      const [data, total] = await Promise.all([
        Model.find(filter).sort(sortBy).skip((page - 1) * limit).limit(limit).populate(o.populate).lean(),
        Model.countDocuments(filter),
      ]);
      if (o.decorate) await o.decorate(req, data);
      res.json({ data, total, page, pages: Math.max(Math.ceil(total / limit), 1), limit });
    })
  );

  // ---------- READ ----------
  router.get(
    '/:id',
    authorize(...roles.read),
    asyncHandler(async (req, res) => {
      const doc = await findOneScoped(req, req.params.id);
      await doc.populate(o.populate);
      res.json(await toPlain(req, doc));
    })
  );

  // ---------- CREATE ----------
  router.post(
    '/',
    authorize(...roles.create),
    asyncHandler(async (req, res) => {
      const data = sanitize(req.body, o.allowed);
      await checkRefs(req, data);
      if (o.defaults) Object.assign(data, o.defaults(req));
      data.companyId = req.companyId;
      data.isDemo = !!req.user.isDemo;
      if (o.beforeCreate) await o.beforeCreate(req, data);
      const doc = await Model.create(data);
      if (o.log) await logActivity(req, 'create', o.label, doc._id, `${req.user.name} created ${o.label.toLowerCase()} "${titleOf(doc)}"`);
      if (o.afterCreate) await o.afterCreate(req, doc);
      await doc.populate(o.populate);
      res.status(201).json(await toPlain(req, doc));
    })
  );

  // ---------- UPDATE ----------
  router.put(
    '/:id',
    authorize(...roles.update),
    asyncHandler(async (req, res) => {
      const doc = await findOneScoped(req, req.params.id);
      if (o.canModify && !(await o.canModify(req, doc))) throw new ApiError(403, `You cannot edit this ${o.label.toLowerCase()}`);
      const fields = typeof o.allowedUpdate === 'function' ? o.allowedUpdate(req, doc) : o.allowedUpdate || o.allowed;
      const data = sanitize(req.body, fields);
      await checkRefs(req, data);
      const before = doc.toObject();
      if (o.beforeUpdate) await o.beforeUpdate(req, data, doc);
      doc.set(data);
      await doc.save();
      if (o.log) await logActivity(req, 'update', o.label, doc._id, `${req.user.name} updated ${o.label.toLowerCase()} "${titleOf(doc)}"`);
      if (o.afterUpdate) await o.afterUpdate(req, doc, before);
      await doc.populate(o.populate);
      res.json(await toPlain(req, doc));
    })
  );

  // ---------- DELETE ----------
  router.delete(
    '/:id',
    authorize(...roles.remove),
    asyncHandler(async (req, res) => {
      const doc = await findOneScoped(req, req.params.id);
      if (o.canDelete && !(await o.canDelete(req, doc))) throw new ApiError(403, `You cannot delete this ${o.label.toLowerCase()}`);
      await doc.deleteOne();
      if (o.log) await logActivity(req, 'delete', o.label, doc._id, `${req.user.name} deleted ${o.label.toLowerCase()} "${titleOf(doc)}"`);
      if (o.afterDelete) await o.afterDelete(req, doc);
      res.json({ message: `${o.label} deleted` });
    })
  );

  return router;
}
module.exports = { crud, ALL, STAFF };

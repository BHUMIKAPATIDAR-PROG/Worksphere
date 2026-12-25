const mongoose = require('mongoose');
const { Schema } = mongoose;
module.exports = mongoose.model(
  'ActivityLog',
  new Schema(
    {
      companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
      user: { type: Schema.Types.ObjectId, ref: 'User' },
      action: { type: String, enum: ['create', 'update', 'delete', 'login', 'approve', 'reject', 'upload', 'check-in', 'check-out', 'other'], default: 'other' },
      entity: { type: String, default: '' },
      entityId: { type: Schema.Types.ObjectId },
      message: { type: String, required: true },
      isDemo: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);

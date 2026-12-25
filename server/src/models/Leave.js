const mongoose = require('mongoose');
const { Schema } = mongoose;
module.exports = mongoose.model(
  'Leave',
  new Schema(
    {
      companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
      user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      type: { type: String, enum: ['Casual', 'Sick', 'Earned'], required: true },
      from: { type: Date, required: true },
      to: { type: Date, required: true },
      days: { type: Number, default: 1 },
      reason: { type: String, default: '' },
      status: { type: String, enum: ['Pending', 'Approved', 'Rejected', 'Cancelled'], default: 'Pending' },
      reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      reviewNote: { type: String, default: '' },
      isDemo: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);

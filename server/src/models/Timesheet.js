const mongoose = require('mongoose');
const { Schema } = mongoose;
module.exports = mongoose.model(
  'Timesheet',
  new Schema(
    {
      companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
      user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
      date: { type: Date, required: true },
      hours: { type: Number, required: true, min: 0.25, max: 24 },
      description: { type: String, default: '' },
      status: { type: String, enum: ['Submitted', 'Approved', 'Rejected'], default: 'Submitted' },
      reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      isDemo: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);

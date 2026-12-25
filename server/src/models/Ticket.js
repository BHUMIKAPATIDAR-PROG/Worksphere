const mongoose = require('mongoose');
const { Schema } = mongoose;
module.exports = mongoose.model(
  'Ticket',
  new Schema(
    {
      companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
      code: { type: String, default: '' },
      subject: { type: String, required: true, trim: true, maxlength: 140 },
      description: { type: String, default: '', maxlength: 3000 },
      category: { type: String, enum: ['IT Support', 'HR', 'Payroll', 'Facilities', 'Access Request', 'Other'], default: 'IT Support' },
      priority: { type: String, enum: ['Low', 'Medium', 'High', 'Urgent'], default: 'Medium' },
      status: { type: String, enum: ['Open', 'In Progress', 'Resolved', 'Closed'], default: 'Open' },
      createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      assignedTo: { type: Schema.Types.ObjectId, ref: 'User', default: null },
      resolution: { type: String, default: '', maxlength: 2000 },
      resolvedAt: { type: Date },
      isDemo: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);

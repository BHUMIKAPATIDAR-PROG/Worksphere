const mongoose = require('mongoose');
const { Schema } = mongoose;
module.exports = mongoose.model(
  'Expense',
  new Schema(
    {
      companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
      user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      title: { type: String, required: true, trim: true },
      category: { type: String, enum: ['Travel', 'Food', 'Software', 'Hardware', 'Training', 'Other'], default: 'Other' },
      amount: { type: Number, required: true, min: 1 },
      date: { type: Date, default: Date.now },
      description: { type: String, default: '' },
      status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
      reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      isDemo: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);

const mongoose = require('mongoose');
const { Schema } = mongoose;
module.exports = mongoose.model(
  'Goal',
  new Schema(
    {
      companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
      user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      title: { type: String, required: true, trim: true },
      description: { type: String, default: '' },
      progress: { type: Number, default: 0, min: 0, max: 100 },
      dueDate: { type: Date },
      status: { type: String, enum: ['Not Started', 'In Progress', 'Achieved'], default: 'Not Started' },
      isDemo: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);

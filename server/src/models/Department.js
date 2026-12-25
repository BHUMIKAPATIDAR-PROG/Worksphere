const mongoose = require('mongoose');
const { Schema } = mongoose;
module.exports = mongoose.model(
  'Department',
  new Schema(
    {
      companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
      name: { type: String, required: true, trim: true },
      description: { type: String, default: '' },
      head: { type: Schema.Types.ObjectId, ref: 'User', default: null },
      isDemo: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);

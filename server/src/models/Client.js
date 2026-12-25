const mongoose = require('mongoose');
const { Schema } = mongoose;
module.exports = mongoose.model(
  'Client',
  new Schema(
    {
      companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
      name: { type: String, required: true, trim: true },
      industry: { type: String, default: '' },
      contactName: { type: String, default: '' },
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
      isDemo: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);

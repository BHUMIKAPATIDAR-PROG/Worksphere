const mongoose = require('mongoose');
const { Schema } = mongoose;
module.exports = mongoose.model(
  'Feedback',
  new Schema(
    {
      companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
      user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      givenBy: { type: Schema.Types.ObjectId, ref: 'User' },
      month: { type: String, required: true }, // YYYY-MM
      rating: { type: Number, min: 1, max: 5, required: true },
      comment: { type: String, default: '' },
      isDemo: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);

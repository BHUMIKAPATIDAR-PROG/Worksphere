const mongoose = require('mongoose');
const { Schema } = mongoose;
// Public company review written by a logged-in WorkSphere user about a company OTHER than their own.
// Not tenant-private data: it is shown in the public directory. Only a display name + the author's company name are exposed.
module.exports = mongoose.model(
  'Review',
  new Schema(
    {
      company: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
      author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      authorName: { type: String, default: '' },
      authorCompany: { type: String, default: '' },
      rating: { type: Number, required: true, min: 1, max: 5 },
      title: { type: String, required: true, trim: true, maxlength: 120 },
      text: { type: String, default: '', trim: true, maxlength: 1500 },
      hidden: { type: Boolean, default: false }, // moderated by the super admin
      isDemo: { type: Boolean, default: false },
    },
    { timestamps: true }
  ).index({ company: 1, author: 1 }, { unique: true })
);

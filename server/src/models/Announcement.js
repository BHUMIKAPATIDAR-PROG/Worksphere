const mongoose = require('mongoose');
const { Schema } = mongoose;
module.exports = mongoose.model(
  'Announcement',
  new Schema(
    {
      companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
      title: { type: String, required: true, trim: true },
      body: { type: String, default: '' },
      category: { type: String, enum: ['Notice', 'Holiday', 'Policy', 'New Joiner', 'Event'], default: 'Notice' },
      author: { type: Schema.Types.ObjectId, ref: 'User' },
      pinned: { type: Boolean, default: false },
      isPublic: { type: Boolean, default: false }, // visible on the public company directory
      isDemo: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);

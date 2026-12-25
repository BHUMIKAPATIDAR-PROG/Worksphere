const mongoose = require('mongoose');
const { Schema } = mongoose;
module.exports = mongoose.model(
  'Meeting',
  new Schema(
    {
      companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
      title: { type: String, required: true, trim: true },
      agenda: { type: String, default: '' },
      organizer: { type: Schema.Types.ObjectId, ref: 'User' },
      participants: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      project: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
      start: { type: Date, required: true },
      end: { type: Date, required: true },
      location: { type: String, default: 'Google Meet' },
      isDemo: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);

const mongoose = require('mongoose');
const { Schema } = mongoose;
module.exports = mongoose.model(
  'Document',
  new Schema(
    {
      companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
      title: { type: String, required: true, trim: true },
      description: { type: String, default: '' },
      category: { type: String, enum: ['Policy', 'Handbook', 'Project', 'Shared', 'Finance'], default: 'Shared' },
      visibility: { type: String, enum: ['all', 'managers', 'admin'], default: 'all' },
      project: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
      task: { type: Schema.Types.ObjectId, ref: 'Task', default: null }, // task attachment
      fileId: { type: String, default: '' }, // GridFS file id
      originalName: { type: String, default: '' },
      mimetype: { type: String, default: '' },
      size: { type: Number, default: 0 },
      uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      isDemo: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);

const mongoose = require('mongoose');
const { Schema } = mongoose;
const ProjectSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    code: { type: String, default: '' },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    topic: { type: String, default: '', trim: true },
    technologies: [{ type: String }],
    workScope: [{ type: String }],
    client: { type: Schema.Types.ObjectId, ref: 'Client', default: null },
    manager: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: ['Planning', 'In Progress', 'Review', 'Completed', 'On Hold'], default: 'Planning' },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
    startDate: { type: Date },
    deadline: { type: Date },
    budget: { type: Number, default: 0 },
    comments: [
      {
        user: { type: Schema.Types.ObjectId, ref: 'User' },
        text: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);
module.exports = mongoose.model('Project', ProjectSchema);

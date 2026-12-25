const mongoose = require('mongoose');
const { Schema } = mongoose;

const UserSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', default: null, index: true },
    empId: { type: String, default: '' },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['superadmin', 'admin', 'manager', 'employee'], default: 'employee' },
    designation: { type: String, default: '' },
    department: { type: Schema.Types.ObjectId, ref: 'Department', default: null },
    reportingManager: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    phone: { type: String, default: '' },
    joiningDate: { type: Date, default: Date.now },
    skills: [{ type: String }],
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    avatarColor: { type: String, default: '#4f46e5' },
    isDemo: { type: Boolean, default: false },
    resetToken: { type: String, select: false },
    resetExpires: { type: Date, select: false },
    lastLogin: { type: Date },
    onboarding: [{ title: String, done: { type: Boolean, default: false }, doneAt: Date, _id: false }],
  },
  { timestamps: true }
);
UserSchema.index({ companyId: 1, empId: 1 });
module.exports = mongoose.model('User', UserSchema);

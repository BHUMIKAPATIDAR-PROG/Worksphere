const mongoose = require('mongoose');
const { Schema } = mongoose;
const AttendanceSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    checkIn: { type: Date },
    checkOut: { type: Date },
    workHours: { type: Number, default: 0 },
    status: { type: String, enum: ['Present', 'Absent', 'Half-day', 'Late', 'On Leave'], default: 'Present' },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);
AttendanceSchema.index({ companyId: 1, user: 1, date: 1 }, { unique: true });
module.exports = mongoose.model('Attendance', AttendanceSchema);

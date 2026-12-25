const mongoose = require('mongoose');
const { Schema } = mongoose;
const MessageSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    room: { type: String, required: true }, // general | project:<id> | dm:<idA>:<idB>
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, maxlength: 2000 },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);
MessageSchema.index({ companyId: 1, room: 1, createdAt: -1 });
module.exports = mongoose.model('Message', MessageSchema);

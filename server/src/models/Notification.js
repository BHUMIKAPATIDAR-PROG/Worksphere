const mongoose = require('mongoose');
const { Schema } = mongoose;
const NotificationSchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, default: '' },
    type: { type: String, default: 'info' },
    link: { type: String, default: '' },
    read: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);
module.exports = mongoose.model('Notification', NotificationSchema);

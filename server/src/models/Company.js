const mongoose = require('mongoose');
const { Schema } = mongoose;

const CompanySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    industry: { type: String, default: 'IT Services' },
    location: { type: String, default: '' },
    description: { type: String, default: '' },
    website: { type: String, default: '' },
    // public profile (shown in the company directory - never contains project/employee data)
    foundedYear: { type: Number, default: null },
    ceoName: { type: String, default: '' },
    tagline: { type: String, default: '' },
    workCulture: { type: String, default: '' },
    coreValues: [{ type: String }],
    services: [{ type: String }],
    isListed: { type: Boolean, default: true },
    verified: { type: Boolean, default: false }, // confirmed as a genuine company by the platform team
    verifiedAt: { type: Date },
    planChangedAt: { type: Date },
    isReference: { type: Boolean, default: false }, // directory-only public profile (not a WorkSphere workspace)
    headquarters: { city: { type: String, default: '' }, state: { type: String, default: '' }, country: { type: String, default: '' } },
    locations: [{ type: String }],
    sizeRange: { type: String, enum: ['', '1-10', '11-50', '51-200', '201-500', '501-1000', '1001-5000', '5001+'], default: '' },
    technologies: [{ type: String }],
    workMode: { type: String, enum: ['', 'Remote', 'Hybrid', 'Office'], default: '' },
    benefits: [{ type: String }],
    leadership: [{ name: { type: String, trim: true }, role: { type: String, trim: true }, _id: false }],
    careersUrl: { type: String, default: '' },
    socialLinks: { linkedin: { type: String, default: '' }, twitter: { type: String, default: '' }, other: { type: String, default: '' } },
    milestones: [{ year: Number, text: String, _id: false }],
    hiring: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
    brandColor: { type: String, default: '#4f46e5' },
    plan: { type: String, enum: ['Free', 'Pro', 'Enterprise'], default: 'Free' },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
    isDemo: { type: Boolean, default: false },
    settings: {
      workStart: { type: String, default: '09:30' },
      lateAfter: { type: String, default: '10:00' },
      leavePolicy: {
        casual: { type: Number, default: 12 },
        sick: { type: Number, default: 10 },
        earned: { type: Number, default: 15 },
      },
    },
  },
  { timestamps: true }
);
module.exports = mongoose.model('Company', CompanySchema);

import mongoose, { Schema, type Types } from 'mongoose';

export interface IUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: 'personal' | 'educator' | 'company_admin' | 'advertiser';
  headline?: string;
  city?: string;
  avatar?: string;
  isVerified: boolean;
  swapCredits: number;
  profileStrength: number;
  onboardingComplete: boolean;
  intent?: string;
  phone?: string;
  phoneCountryCode?: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  googleId?: string;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['personal', 'educator', 'company_admin', 'advertiser'],
      default: 'personal',
    },
    headline: { type: String, trim: true, maxlength: 240 },
    city: { type: String, trim: true, maxlength: 100 },
    avatar: { type: String, trim: true },
    isVerified: { type: Boolean, default: false },
    swapCredits: { type: Number, default: 0, min: 0 },
    profileStrength: { type: Number, default: 15, min: 0, max: 100 },
    onboardingComplete: { type: Boolean, default: false },
    intent: { type: String, trim: true },
    phone: { type: String, trim: true, unique: true, sparse: true },
    phoneCountryCode: { type: String, trim: true, default: 'IN' },
    emailVerified: { type: Boolean, default: false },
    phoneVerified: { type: Boolean, default: false },
    googleId: { type: String, trim: true, unique: true, sparse: true },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

schema.index({ name: 'text', email: 'text' });

export default (mongoose.models.User as mongoose.Model<IUser>) || mongoose.model<IUser>('User', schema);

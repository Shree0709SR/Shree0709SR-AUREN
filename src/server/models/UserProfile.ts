import mongoose, { Schema, type Types } from 'mongoose';

export interface ISkillOffered {
  name: string;
  proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  years?: number;
}

export interface IAvailabilitySlot {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  startTime: string;
  endTime: string;
}

export interface IUserProfile {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  displayName: string;
  avatar?: string;
  headline: string;
  about: string;
  education: string;
  currentRole: string;
  city: string;
  skillsOffered: ISkillOffered[];
  skillsWanted: string[];
  experience: string;
  learningInterests: string[];
  availability: IAvailabilitySlot[];
  preferredMethod: 'video' | 'chat' | 'hybrid';
  languages: string[];
  portfolioLinks: string[];
  sessionPreferences: string;
  completionScore: number;
  exchangeEnabled?: boolean;
  isExchangeReady: boolean;
  createdAt: Date;
  updatedAt: Date;
  isDemo?: boolean;
}

const skillSchema = new Schema<ISkillOffered>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    proficiency: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'expert'],
      default: 'intermediate',
    },
    years: { type: Number, min: 0, max: 60 },
  },
  { _id: false },
);

const slotSchema = new Schema<IAvailabilitySlot>(
  {
    day: { type: String, enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
  },
  { _id: false },
);

const schema = new Schema<IUserProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    displayName: { type: String, default: '', trim: true, maxlength: 120 },
    avatar: { type: String, trim: true },
    headline: { type: String, default: '', trim: true, maxlength: 240 },
    about: { type: String, default: '', trim: true, maxlength: 4000 },
    education: { type: String, default: '', trim: true, maxlength: 400 },
    currentRole: { type: String, default: '', trim: true, maxlength: 200 },
    city: { type: String, default: '', trim: true, maxlength: 100 },
    skillsOffered: { type: [skillSchema], default: [] },
    skillsWanted: [{ type: String, trim: true, maxlength: 80 }],
    experience: { type: String, default: '', trim: true, maxlength: 2000 },
    learningInterests: [{ type: String, trim: true, maxlength: 80 }],
    availability: { type: [slotSchema], default: [] },
    preferredMethod: { type: String, enum: ['video', 'chat', 'hybrid'], default: 'video' },
    languages: [{ type: String, trim: true, maxlength: 40 }],
    portfolioLinks: [{ type: String, trim: true, maxlength: 400 }],
    sessionPreferences: { type: String, default: '', trim: true, maxlength: 500 },
    completionScore: { type: Number, default: 0, min: 0, max: 100 },
    exchangeEnabled: { type: Boolean, default: false, index: true },
    isExchangeReady: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

schema.index({ 'skillsOffered.name': 1 });
schema.index({ skillsWanted: 1 });
schema.index({ isExchangeReady: 1, updatedAt: -1 });

export default (mongoose.models.UserProfile as mongoose.Model<IUserProfile>) ||
  mongoose.model<IUserProfile>('UserProfile', schema);

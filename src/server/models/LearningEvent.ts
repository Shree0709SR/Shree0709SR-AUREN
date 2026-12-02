import mongoose, { Schema, type Types } from 'mongoose';

export interface ILearningEvent {
  _id: Types.ObjectId;
  eventType: 'live_session' | 'webinar';
  title: string;
  description: string;
  category: string;
  topic: string;
  audienceTag: 'technical' | 'professional' | 'student' | 'general';
  isWorkshop: boolean;
  isFree: boolean;
  price: number;
  coverImage?: string;
  promoVideoUrl?: string;
  language: string;
  objectives: string[];
  prerequisites: string[];
  agenda: string[];
  tags: string[];
  organizer: {
    userId: Types.ObjectId;
    name: string;
    organization?: string;
    email?: string;
    bio?: string;
    coHosts?: string[];
    promoters?: string[];
    contactInfo?: string;
  };
  speakers: Array<{ name: string; role: string; bio?: string }>;
  startsAt: Date;
  endsAt: Date;
  timeZone: string;
  registrationOpensAt?: Date;
  registrationClosesAt?: Date;
  reminderSchedule: string[];
  accessType: 'public' | 'restricted' | 'limited_seat' | 'selected_attendee' | 'followers_only';
  maxParticipants: number;
  registrationRequired: boolean;
  approvalRequired: boolean;
  studentOnly: boolean;
  requiredSkills: string[];
  allowedOrganizations: string[];
  customQuestions: string[];
  terms?: string;
  attendanceRequirement?: string;
  waitlistEnabled: boolean;
  invitedUserIds: Types.ObjectId[];
  moderation: {
    requireCamera: boolean;
    requireMic: boolean;
    allowScreenShare: boolean;
    allowChat: boolean;
  };
  status: 'draft' | 'scheduled' | 'published' | 'live' | 'ended';
  livekitRoomName: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  registrationCount: number;
  createdAt: Date;
  updatedAt: Date;
  isFeatured?: boolean;
  isDemo?: boolean;
}

const schema = new Schema<ILearningEvent>(
  {
    eventType: { type: String, enum: ['live_session', 'webinar'], required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 8000 },
    category: { type: String, required: true, trim: true, maxlength: 80, index: true },
    topic: { type: String, default: '', trim: true, maxlength: 120 },
    audienceTag: { type: String, enum: ['technical', 'professional', 'student', 'general'], default: 'general' },
    isWorkshop: { type: Boolean, default: false },
    isFree: { type: Boolean, default: true },
    price: { type: Number, default: 0, min: 0 },
    coverImage: { type: String, trim: true },
    promoVideoUrl: { type: String, trim: true },
    language: { type: String, default: 'English', trim: true },
    objectives: [{ type: String, trim: true }],
    prerequisites: [{ type: String, trim: true }],
    agenda: [{ type: String, trim: true }],
    tags: [{ type: String, trim: true, lowercase: true }],
    organizer: {
      userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
      name: { type: String, required: true },
      organization: { type: String },
      email: { type: String },
      bio: { type: String },
      coHosts: [{ type: String }],
      promoters: [{ type: String }],
      contactInfo: { type: String },
    },
    speakers: [{ name: String, role: String, bio: String }],
    startsAt: { type: Date, required: true, index: true },
    endsAt: { type: Date, required: true },
    timeZone: { type: String, default: 'Asia/Kolkata' },
    registrationOpensAt: { type: Date },
    registrationClosesAt: { type: Date },
    reminderSchedule: [{ type: String }],
    accessType: {
      type: String,
      enum: ['public', 'restricted', 'limited_seat', 'selected_attendee', 'followers_only'],
      default: 'public',
    },
    maxParticipants: { type: Number, default: 100, min: 1, max: 10000 },
    registrationRequired: { type: Boolean, default: true },
    approvalRequired: { type: Boolean, default: false },
    studentOnly: { type: Boolean, default: false },
    requiredSkills: [{ type: String }],
    allowedOrganizations: [{ type: String }],
    customQuestions: [{ type: String }],
    terms: { type: String },
    attendanceRequirement: { type: String },
    waitlistEnabled: { type: Boolean, default: true },
    invitedUserIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    moderation: {
      requireCamera: { type: Boolean, default: false },
      requireMic: { type: Boolean, default: false },
      allowScreenShare: { type: Boolean, default: true },
      allowChat: { type: Boolean, default: true },
    },
    status: { type: String, enum: ['draft', 'scheduled', 'published', 'live', 'ended'], default: 'published', index: true },
    livekitRoomName: { type: String, required: true, unique: true },
    viewCount: { type: Number, default: 0, min: 0 },
    likeCount: { type: Number, default: 0, min: 0 },
    commentCount: { type: Number, default: 0, min: 0 },
    registrationCount: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false, index: true },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

schema.index({ status: 1, startsAt: 1 });
schema.index({ registrationCount: -1, likeCount: -1, viewCount: -1 });
schema.index({ title: 'text', description: 'text', topic: 'text' });

export default (mongoose.models.LearningEvent as mongoose.Model<ILearningEvent>) ||
  mongoose.model<ILearningEvent>('LearningEvent', schema);

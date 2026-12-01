import mongoose, { Schema, type Types } from 'mongoose';

export interface IEventRegistration {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  userId: Types.ObjectId;
  status: 'pending' | 'approved' | 'rejected' | 'waitlisted';
  answers: Array<{ question: string; answer: string }>;
  attended: boolean;
  joinedAt?: Date;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const regSchema = new Schema<IEventRegistration>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'LearningEvent', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'waitlisted'], default: 'approved' },
    answers: [{ question: String, answer: String }],
    attended: { type: Boolean, default: false },
    joinedAt: { type: Date },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { timestamps: true },
);
regSchema.index({ eventId: 1, userId: 1 }, { unique: true });
regSchema.index({ userId: 1, status: 1 });

export interface IEventInteraction {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  userId: Types.ObjectId;
  kind: 'like' | 'save';
  createdAt: Date;
}

const interSchema = new Schema<IEventInteraction>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'LearningEvent', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: ['like', 'save'], required: true },
  },
  { timestamps: true },
);
interSchema.index({ eventId: 1, userId: 1, kind: 1 }, { unique: true });

export interface IEventPost {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  userId: Types.ObjectId;
  kind: 'question' | 'comment';
  body: string;
  upvotes: Types.ObjectId[];
  answered: boolean;
  createdAt: Date;
}

const eventPostSchema = new Schema<IEventPost>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'LearningEvent', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: ['question', 'comment'], required: true },
    body: { type: String, required: true, trim: true, maxlength: 4000 },
    upvotes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    answered: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const EventRegistrationModel =
  (mongoose.models.EventRegistration as mongoose.Model<IEventRegistration>) ||
  mongoose.model<IEventRegistration>('EventRegistration', regSchema);
export const EventInteractionModel =
  (mongoose.models.EventInteraction as mongoose.Model<IEventInteraction>) ||
  mongoose.model<IEventInteraction>('EventInteraction', interSchema);
export const EventPostModel =
  (mongoose.models.EventPost as mongoose.Model<IEventPost>) ||
  mongoose.model<IEventPost>('EventPost', eventPostSchema);

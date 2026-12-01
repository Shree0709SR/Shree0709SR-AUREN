import mongoose, { Schema, type Types } from 'mongoose';

export interface ISwapRating {
  userId: Types.ObjectId;
  rating: number;
  feedback: string;
  skillsLearned: string;
  nextSuggestions: string;
  createdAt: Date;
}

export interface ISwapSession {
  _id: Types.ObjectId;
  swapId: Types.ObjectId;
  participantIds: Types.ObjectId[];
  proposerId: Types.ObjectId;
  startsAt: Date;
  endsAt: Date;
  recurrence: 'one_time' | 'daily' | 'weekly';
  status: 'proposed' | 'confirmed' | 'reschedule_requested' | 'cancelled' | 'completed';
  livekitRoomName: string;
  notes?: string;
  ratings: ISwapRating[];
  createdAt: Date;
  updatedAt: Date;
}

const ratingSchema = new Schema<ISwapRating>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    feedback: { type: String, default: '', maxlength: 2000 },
    skillsLearned: { type: String, default: '', maxlength: 500 },
    nextSuggestions: { type: String, default: '', maxlength: 1000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const schema = new Schema<ISwapSession>(
  {
    swapId: { type: Schema.Types.ObjectId, ref: 'SkillSwap', required: true },
    participantIds: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
    proposerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    recurrence: { type: String, enum: ['one_time', 'daily', 'weekly'], default: 'one_time' },
    status: {
      type: String,
      enum: ['proposed', 'confirmed', 'reschedule_requested', 'cancelled', 'completed'],
      default: 'proposed',
    },
    livekitRoomName: { type: String, required: true, unique: true },
    notes: { type: String, trim: true, maxlength: 2000 },
    ratings: { type: [ratingSchema], default: [] },
  },
  { timestamps: true },
);

schema.index({ swapId: 1, startsAt: 1 });
schema.index({ participantIds: 1, startsAt: 1 });

export default (mongoose.models.SwapSession as mongoose.Model<ISwapSession>) ||
  mongoose.model<ISwapSession>('SwapSession', schema);

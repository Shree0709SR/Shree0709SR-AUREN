import mongoose, { Schema, type Types } from 'mongoose';

export interface IAIConversation {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  section: 'home' | 'learning' | 'skills' | 'workspace' | 'hosting';
  contextId?: string;
  createdAt: Date;
  updatedAt: Date;
  isDemo?: boolean;
}

const schema = new Schema<IAIConversation>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    section: {
      type: String,
      enum: ['home', 'learning', 'skills', 'workspace', 'hosting'],
      default: 'home',
    },
    contextId: { type: String, trim: true },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

schema.index({ userId: 1, updatedAt: -1 });

export default (mongoose.models.AIConversation as mongoose.Model<IAIConversation>) ||
  mongoose.model<IAIConversation>('AIConversation', schema);

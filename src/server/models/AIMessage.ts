import mongoose, { Schema, type Types } from 'mongoose';

export interface IAIMessage {
  _id: Types.ObjectId;
  conversationId: Types.ObjectId;
  userId: Types.ObjectId;
  role: 'user' | 'assistant';
  content: string;
  model?: string;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IAIMessage>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'AIConversation', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, maxlength: 24000 },
    model: { type: String, trim: true },
  },
  { timestamps: true },
);

schema.index({ conversationId: 1, createdAt: 1 });

export default (mongoose.models.AIMessage as mongoose.Model<IAIMessage>) ||
  mongoose.model<IAIMessage>('AIMessage', schema);

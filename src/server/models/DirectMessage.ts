import mongoose, { Schema, type Types } from 'mongoose';

export interface IDirectMessage {
  _id: Types.ObjectId;
  senderId: Types.ObjectId;
  recipientId: Types.ObjectId;
  content: string;
  isRead: boolean;
  isDemo?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IDirectMessage>(
  {
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    content: { type: String, required: true, trim: true, maxlength: 4000 },
    isRead: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

schema.index({ senderId: 1, recipientId: 1, createdAt: 1 });

export default (mongoose.models.DirectMessage as mongoose.Model<IDirectMessage>) ||
  mongoose.model<IDirectMessage>('DirectMessage', schema);

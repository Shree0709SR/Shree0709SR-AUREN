import mongoose, { Schema, type Types } from 'mongoose';

export interface ISkillExchangeRequest {
  _id: Types.ObjectId;
  senderId: Types.ObjectId;
  receiverId: Types.ObjectId;
  teachSkill: string;
  learnSkill: string;
  format: 'video' | 'chat' | 'hybrid';
  proposedAvailability: string;
  message?: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  swapId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  isDemo?: boolean;
}

const schema = new Schema<ISkillExchangeRequest>(
  {
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    receiverId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    teachSkill: { type: String, required: true, trim: true, maxlength: 100 },
    learnSkill: { type: String, required: true, trim: true, maxlength: 100 },
    format: { type: String, enum: ['video', 'chat', 'hybrid'], default: 'video' },
    proposedAvailability: { type: String, required: true, trim: true, maxlength: 300 },
    message: { type: String, trim: true, maxlength: 1500 },
    status: { type: String, enum: ['pending', 'accepted', 'rejected', 'cancelled'], default: 'pending' },
    swapId: { type: Schema.Types.ObjectId, ref: 'SkillSwap' },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

schema.index({ senderId: 1, status: 1, createdAt: -1 });
schema.index({ receiverId: 1, status: 1, createdAt: -1 });

export default (mongoose.models.SkillExchangeRequest as mongoose.Model<ISkillExchangeRequest>) ||
  mongoose.model<ISkillExchangeRequest>('SkillExchangeRequest', schema);

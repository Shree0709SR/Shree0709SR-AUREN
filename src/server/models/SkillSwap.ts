import mongoose, { Schema, type Types } from 'mongoose';

export interface ISkillSwap {
  _id: Types.ObjectId;
  requestId: Types.ObjectId;
  participantIds: Types.ObjectId[];
  initiatorId: Types.ObjectId;
  partnerId: Types.ObjectId;
  initiatorTeaches: string;
  partnerTeaches: string;
  format: 'video' | 'chat' | 'hybrid';
  agreementSummary: string;
  status: 'active' | 'completed' | 'cancelled';
  completionConfirmedBy: Types.ObjectId[];
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  isDemo?: boolean;
}

const schema = new Schema<ISkillSwap>(
  {
    requestId: { type: Schema.Types.ObjectId, ref: 'SkillExchangeRequest', required: true, unique: true },
    participantIds: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
    initiatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    partnerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    initiatorTeaches: { type: String, required: true, trim: true },
    partnerTeaches: { type: String, required: true, trim: true },
    format: { type: String, enum: ['video', 'chat', 'hybrid'], default: 'video' },
    agreementSummary: { type: String, default: '', trim: true, maxlength: 1000 },
    status: { type: String, enum: ['active', 'completed', 'cancelled'], default: 'active' },
    completionConfirmedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    completedAt: { type: Date },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

schema.index({ participantIds: 1, status: 1 });

export default (mongoose.models.SkillSwap as mongoose.Model<ISkillSwap>) ||
  mongoose.model<ISkillSwap>('SkillSwap', schema);

import mongoose, { Schema, type Types } from 'mongoose';

export interface IRtcSignal {
  _id: Types.ObjectId;
  roomName: string;
  senderId: string;
  senderName: string;
  targetId?: string; // omit for 'join' / 'leave' broadcasts
  kind: 'join' | 'offer' | 'answer' | 'ice' | 'leave';
  payload?: unknown;
  expiresAt: Date;
  createdAt: Date;
}

const schema = new Schema<IRtcSignal>(
  {
    roomName: { type: String, required: true, index: true },
    senderId: { type: String, required: true, index: true },
    senderName: { type: String, required: true },
    targetId: { type: String, index: true },
    kind: { type: String, enum: ['join', 'offer', 'answer', 'ice', 'leave'], required: true },
    payload: { type: Schema.Types.Mixed },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default (mongoose.models.RtcSignal as mongoose.Model<IRtcSignal>) ||
  mongoose.model<IRtcSignal>('RtcSignal', schema);

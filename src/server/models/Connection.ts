import mongoose, { Schema, type Types } from 'mongoose';

export interface IConnection {
  _id: Types.ObjectId;
  requesterId: Types.ObjectId;
  recipientId: Types.ObjectId;
  pairKey: string;
  status: 'pending' | 'accepted' | 'rejected';
  respondedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IConnection>(
  {
    requesterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    pairKey: { type: String, required: true, unique: true },
    status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
    respondedAt: { type: Date },
  },
  { timestamps: true },
);

schema.index({ recipientId: 1, status: 1 });
schema.index({ requesterId: 1, status: 1 });

export default (mongoose.models.Connection as mongoose.Model<IConnection>) ||
  mongoose.model<IConnection>('Connection', schema);

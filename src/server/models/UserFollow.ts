import mongoose, { Schema, type Types } from 'mongoose';

export interface IUserFollow {
  _id: Types.ObjectId;
  followerId: Types.ObjectId;
  followingId: Types.ObjectId;
  createdAt: Date;
}

const schema = new Schema<IUserFollow>(
  {
    followerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    followingId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

schema.index({ followerId: 1, followingId: 1 }, { unique: true });
schema.index({ followingId: 1, createdAt: -1 });

export default (mongoose.models.UserFollow as mongoose.Model<IUserFollow>) ||
  mongoose.model<IUserFollow>('UserFollow', schema);

import mongoose, { Schema, type Types } from 'mongoose';

export interface IMediaAsset {
  _id: Types.ObjectId;
  storageKey: string;
  originalName: string;
  mimeType: string;
  size: number;
  data: Buffer;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IMediaAsset>(
  {
    storageKey: { type: String, required: true, unique: true, index: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

export default (mongoose.models.MediaAsset as mongoose.Model<IMediaAsset>) ||
  mongoose.model<IMediaAsset>('MediaAsset', schema);

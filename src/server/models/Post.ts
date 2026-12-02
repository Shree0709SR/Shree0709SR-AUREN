import mongoose, { Schema, type Types } from 'mongoose';

export interface IPostMediaItem {
  url: string;
  storageKey?: string;
  mimeType: string;
  name: string;
  size: number;
  kind: 'image' | 'video';
}

export interface IPost {
  _id: Types.ObjectId;
  authorId: Types.ObjectId;
  title?: string;
  content: string;
  category: string;
  hashtags: string[];
  externalUrl?: string;
  visibility: 'public' | 'followers' | 'connections' | 'private';
  media: IPostMediaItem[];
  likeCount: number;
  commentCount: number;
  shareCount: number;
  createdAt: Date;
  updatedAt: Date;
  isDemo?: boolean;
}

const mediaSchema = new Schema<IPostMediaItem>(
  {
    url: { type: String, required: true },
    storageKey: { type: String },
    mimeType: { type: String, required: true },
    name: { type: String, required: true },
    size: { type: Number, required: true },
    kind: { type: String, enum: ['image', 'video'], required: true },
  },
  { _id: false },
);

const schema = new Schema<IPost>(
  {
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, trim: true, maxlength: 200 },
    content: { type: String, required: true, trim: true, minlength: 1, maxlength: 8000 },
    category: { type: String, default: 'general', trim: true, maxlength: 60 },
    hashtags: [{ type: String, trim: true, lowercase: true, maxlength: 40 }],
    externalUrl: { type: String, trim: true, maxlength: 500 },
    visibility: { type: String, enum: ['public', 'followers', 'connections', 'private'], default: 'public', index: true },
    media: { type: [mediaSchema], default: [] },
    likeCount: { type: Number, default: 0, min: 0 },
    commentCount: { type: Number, default: 0, min: 0 },
    shareCount: { type: Number, default: 0, min: 0 },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

schema.index({ visibility: 1, createdAt: -1 });
schema.index({ hashtags: 1 });
schema.index({ content: 'text' });

export default (mongoose.models.Post as mongoose.Model<IPost>) ||
  mongoose.model<IPost>('Post', schema);

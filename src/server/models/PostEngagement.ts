import mongoose, { Schema, type Types } from 'mongoose';

export interface IPostLike {
  _id: Types.ObjectId;
  postId: Types.ObjectId;
  userId: Types.ObjectId;
  createdAt: Date;
}

const likeSchema = new Schema<IPostLike>(
  {
    postId: { type: Schema.Types.ObjectId, ref: 'Post', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);
likeSchema.index({ postId: 1, userId: 1 }, { unique: true });

export interface IPostSave {
  _id: Types.ObjectId;
  postId: Types.ObjectId;
  userId: Types.ObjectId;
  createdAt: Date;
}

const saveSchema = new Schema<IPostSave>(
  {
    postId: { type: Schema.Types.ObjectId, ref: 'Post', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);
saveSchema.index({ postId: 1, userId: 1 }, { unique: true });

export interface IPostComment {
  _id: Types.ObjectId;
  postId: Types.ObjectId;
  authorId: Types.ObjectId;
  parentId?: Types.ObjectId;
  body: string;
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IPostComment>(
  {
    postId: { type: Schema.Types.ObjectId, ref: 'Post', required: true, index: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    parentId: { type: Schema.Types.ObjectId, ref: 'PostComment' },
    body: { type: String, required: true, trim: true, maxlength: 4000 },
  },
  { timestamps: true },
);

export interface IPostReport {
  _id: Types.ObjectId;
  postId: Types.ObjectId;
  reporterId: Types.ObjectId;
  reason: string;
  status: 'open' | 'reviewed';
  createdAt: Date;
}

const reportSchema = new Schema<IPostReport>(
  {
    postId: { type: Schema.Types.ObjectId, ref: 'Post', required: true },
    reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true, trim: true, maxlength: 1000 },
    status: { type: String, enum: ['open', 'reviewed'], default: 'open' },
  },
  { timestamps: true },
);
reportSchema.index({ postId: 1, reporterId: 1 }, { unique: true });

export const PostLikeModel =
  (mongoose.models.PostLike as mongoose.Model<IPostLike>) || mongoose.model<IPostLike>('PostLike', likeSchema);
export const PostSaveModel =
  (mongoose.models.PostSave as mongoose.Model<IPostSave>) || mongoose.model<IPostSave>('PostSave', saveSchema);
export const PostCommentModel =
  (mongoose.models.PostComment as mongoose.Model<IPostComment>) || mongoose.model<IPostComment>('PostComment', commentSchema);
export const PostReportModel =
  (mongoose.models.PostReport as mongoose.Model<IPostReport>) || mongoose.model<IPostReport>('PostReport', reportSchema);

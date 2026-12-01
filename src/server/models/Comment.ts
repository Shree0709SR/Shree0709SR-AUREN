import mongoose, { Schema, type Types } from 'mongoose';

export interface IComment {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  targetType: string;
  targetId: Types.ObjectId;
  parentId?: Types.ObjectId;
  authorId: Types.ObjectId;
  body: string;
  mentions: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IComment>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    targetType: {
      type: String,
      enum: ['discussion', 'task', 'project', 'announcement'],
      required: true,
    },
    targetId: { type: Schema.Types.ObjectId, required: true },
    parentId: { type: Schema.Types.ObjectId, ref: 'Comment' },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, trim: true, minlength: 1, maxlength: 8000 },
    mentions: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true },
);

schema.index({ workspaceId: 1, targetType: 1, targetId: 1, createdAt: 1 });

export default (mongoose.models.Comment as mongoose.Model<IComment>) ||
  mongoose.model<IComment>('Comment', schema);

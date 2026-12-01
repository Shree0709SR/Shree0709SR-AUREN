import mongoose, { Schema, type Types } from 'mongoose';

export interface IDiscussion {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  projectId?: Types.ObjectId;
  channel: string;
  title: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IDiscussion>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project' },
    channel: { type: String, required: true, trim: true, lowercase: true, default: 'general' },
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

schema.index({ workspaceId: 1, channel: 1, updatedAt: -1 });

export default (mongoose.models.Discussion as mongoose.Model<IDiscussion>) ||
  mongoose.model<IDiscussion>('Discussion', schema);

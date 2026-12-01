import mongoose, { Schema, type Types } from 'mongoose';
import { WORKSPACE_ROLES } from '@/types/work';

export interface IWorkspaceMembership {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  userId: Types.ObjectId;
  role: string;
  status: 'active' | 'left';
  joinedAt: Date;
  invitedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IWorkspaceMembership>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: WORKSPACE_ROLES, required: true, default: 'member' },
    status: { type: String, enum: ['active', 'left'], default: 'active' },
    joinedAt: { type: Date, default: Date.now },
    invitedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

schema.index({ workspaceId: 1, userId: 1 }, { unique: true });
schema.index({ userId: 1, status: 1 });

export default (mongoose.models.WorkspaceMembership as mongoose.Model<IWorkspaceMembership>) ||
  mongoose.model<IWorkspaceMembership>('WorkspaceMembership', schema);

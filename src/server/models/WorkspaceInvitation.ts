import mongoose, { Schema, type Types } from 'mongoose';
import { INVITATION_STATUSES, WORKSPACE_ROLES } from '@/types/work';

export interface IWorkspaceInvitation {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  email: string;
  userId?: Types.ObjectId;
  role: string;
  message?: string;
  tokenHash: string;
  status: string;
  expiresAt: Date;
  invitedBy: Types.ObjectId;
  respondedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IWorkspaceInvitation>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, enum: WORKSPACE_ROLES, required: true, default: 'member' },
    message: { type: String, trim: true, maxlength: 1000 },
    tokenHash: { type: String, required: true, unique: true },
    status: { type: String, enum: INVITATION_STATUSES, default: 'pending' },
    expiresAt: { type: Date, required: true },
    invitedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    respondedAt: { type: Date },
  },
  { timestamps: true },
);

schema.index({ workspaceId: 1, status: 1, createdAt: -1 });
schema.index({ email: 1, status: 1 });

export default (mongoose.models.WorkspaceInvitation as mongoose.Model<IWorkspaceInvitation>) ||
  mongoose.model<IWorkspaceInvitation>('WorkspaceInvitation', schema);

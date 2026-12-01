import mongoose, { Schema, type Types } from 'mongoose';
import { JOIN_REQUEST_STATUSES } from '@/types/work';

export interface IWorkspaceJoinRequest {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  userId: Types.ObjectId;
  message?: string;
  status: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IWorkspaceJoinRequest>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, trim: true, maxlength: 1000 },
    status: { type: String, enum: JOIN_REQUEST_STATUSES, default: 'pending' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { timestamps: true },
);

schema.index(
  { workspaceId: 1, userId: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } },
);
schema.index({ workspaceId: 1, status: 1, createdAt: -1 });

export default (mongoose.models.WorkspaceJoinRequest as mongoose.Model<IWorkspaceJoinRequest>) ||
  mongoose.model<IWorkspaceJoinRequest>('WorkspaceJoinRequest', schema);

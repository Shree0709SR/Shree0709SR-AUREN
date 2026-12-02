import mongoose, { Schema, type Types } from 'mongoose';
import { PRIORITIES, PROJECT_STATUSES } from '@/types/work';

export interface IProject {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  title: string;
  description: string;
  category: string;
  startDate?: Date;
  deadline?: Date;
  priority: string;
  status: string;
  managerId: Types.ObjectId;
  memberIds: Types.ObjectId[];
  progress: number;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  isDemo?: boolean;
}

const schema = new Schema<IProject>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    category: { type: String, required: true, trim: true, default: 'general' },
    startDate: { type: Date },
    deadline: { type: Date },
    priority: { type: String, enum: PRIORITIES, default: 'medium' },
    status: { type: String, enum: PROJECT_STATUSES, default: 'planning' },
    managerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    memberIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    progress: { type: Number, default: 0, min: 0, max: 100 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

schema.index({ workspaceId: 1, status: 1, updatedAt: -1 });
schema.index({ managerId: 1 });
schema.index({ title: 'text', description: 'text' });

export default (mongoose.models.Project as mongoose.Model<IProject>) ||
  mongoose.model<IProject>('Project', schema);

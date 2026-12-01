import mongoose, { Schema, type Types } from 'mongoose';
import { STAGE_STATUSES } from '@/types/work';

export interface IProjectStage {
  _id: Types.ObjectId;
  projectId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  title: string;
  description: string;
  deadline?: Date;
  order: number;
  assigneeId?: Types.ObjectId;
  status: string;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IProjectStage>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
    description: { type: String, default: '', trim: true, maxlength: 2000 },
    deadline: { type: Date },
    order: { type: Number, default: 0, min: 0 },
    assigneeId: { type: Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: STAGE_STATUSES, default: 'pending' },
    completedAt: { type: Date },
  },
  { timestamps: true },
);

schema.index({ projectId: 1, order: 1 });

export default (mongoose.models.ProjectStage as mongoose.Model<IProjectStage>) ||
  mongoose.model<IProjectStage>('ProjectStage', schema);

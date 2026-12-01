import mongoose, { Schema, type Types } from 'mongoose';
import { PRIORITIES, TASK_STATUSES } from '@/types/work';

export interface ITask {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId;
  title: string;
  description: string;
  status: string;
  priority: string;
  deadline?: Date;
  assigneeId?: Types.ObjectId;
  createdBy: Types.ObjectId;
  tags: string[];
  order: number;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<ITask>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
    description: { type: String, default: '', trim: true, maxlength: 4000 },
    status: { type: String, enum: TASK_STATUSES, default: 'todo' },
    priority: { type: String, enum: PRIORITIES, default: 'medium' },
    deadline: { type: Date },
    assigneeId: { type: Schema.Types.ObjectId, ref: 'User' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tags: [{ type: String, trim: true }],
    order: { type: Number, default: 0 },
    completedAt: { type: Date },
  },
  { timestamps: true },
);

schema.index({ workspaceId: 1, status: 1, deadline: 1 });
schema.index({ projectId: 1, status: 1, order: 1 });
schema.index({ assigneeId: 1, status: 1 });
schema.index({ title: 'text', description: 'text' });

export default (mongoose.models.Task as mongoose.Model<ITask>) ||
  mongoose.model<ITask>('Task', schema);

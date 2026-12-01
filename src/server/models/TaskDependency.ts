import mongoose, { Schema, type Types } from 'mongoose';

export interface ITaskDependency {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  taskId: Types.ObjectId;
  dependsOnTaskId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<ITaskDependency>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
    dependsOnTaskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
  },
  { timestamps: true },
);

schema.index({ taskId: 1, dependsOnTaskId: 1 }, { unique: true });
schema.index({ dependsOnTaskId: 1 });

export default (mongoose.models.TaskDependency as mongoose.Model<ITaskDependency>) ||
  mongoose.model<ITaskDependency>('TaskDependency', schema);

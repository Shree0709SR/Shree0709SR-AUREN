import mongoose, { Schema, type Types } from 'mongoose';

export interface IFileAttachment {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  projectId?: Types.ObjectId;
  taskId?: Types.ObjectId;
  uploaderId: Types.ObjectId;
  originalName: string;
  storedName: string;
  storageKey: string;
  mimeType: string;
  size: number;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IFileAttachment>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project' },
    taskId: { type: Schema.Types.ObjectId, ref: 'Task' },
    uploaderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    originalName: { type: String, required: true, maxlength: 240 },
    storedName: { type: String, required: true },
    storageKey: { type: String, required: true, unique: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
);

schema.index({ workspaceId: 1, createdAt: -1 });

export default (mongoose.models.FileAttachment as mongoose.Model<IFileAttachment>) ||
  mongoose.model<IFileAttachment>('FileAttachment', schema);

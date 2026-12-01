import mongoose, { Schema, type Types } from 'mongoose';

export interface IActivityLog {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  actorId: Types.ObjectId;
  action: string;
  targetType: string;
  targetId?: Types.ObjectId;
  details?: string;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IActivityLog>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true, maxlength: 200 },
    targetType: { type: String, required: true, maxlength: 60 },
    targetId: { type: Schema.Types.ObjectId },
    details: { type: String, maxlength: 1000 },
  },
  { timestamps: true },
);

schema.index({ workspaceId: 1, createdAt: -1 });

export default (mongoose.models.ActivityLog as mongoose.Model<IActivityLog>) ||
  mongoose.model<IActivityLog>('ActivityLog', schema);

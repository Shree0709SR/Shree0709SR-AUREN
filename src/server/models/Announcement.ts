import mongoose, { Schema, type Types } from 'mongoose';

export interface IAnnouncement {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  projectId?: Types.ObjectId;
  title: string;
  body: string;
  authorId: Types.ObjectId;
  pinned: boolean;
  createdAt: Date;
  updatedAt: Date;
  isDemo?: boolean;
}

const schema = new Schema<IAnnouncement>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project' },
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
    body: { type: String, required: true, trim: true, maxlength: 8000 },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    pinned: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

schema.index({ workspaceId: 1, pinned: -1, createdAt: -1 });

export default (mongoose.models.Announcement as mongoose.Model<IAnnouncement>) ||
  mongoose.model<IAnnouncement>('Announcement', schema);

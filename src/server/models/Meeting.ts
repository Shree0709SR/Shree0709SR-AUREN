import mongoose, { Schema, type Types } from 'mongoose';

export interface IMeeting {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  projectId?: Types.ObjectId;
  title: string;
  startsAt: Date;
  durationMinutes: number;
  meetingUrl?: string;
  notes?: string;
  createdBy: Types.ObjectId;
  attendeeIds: Types.ObjectId[];
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IMeeting>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project' },
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
    startsAt: { type: Date, required: true },
    durationMinutes: { type: Number, default: 30, min: 5, max: 480 },
    meetingUrl: { type: String, trim: true },
    notes: { type: String, trim: true, maxlength: 4000 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    attendeeIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: ['scheduled', 'completed', 'cancelled'], default: 'scheduled' },
  },
  { timestamps: true },
);

schema.index({ workspaceId: 1, startsAt: 1 });

export default (mongoose.models.Meeting as mongoose.Model<IMeeting>) ||
  mongoose.model<IMeeting>('Meeting', schema);

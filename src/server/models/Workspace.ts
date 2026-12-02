import mongoose, { Schema, type Types } from 'mongoose';
import {
  WORKSPACE_CATEGORIES, WORKSPACE_PURPOSES, WORKSPACE_STATUSES, WORKSPACE_VISIBILITIES,
} from '@/types/work';

export interface IWorkspace {
  _id: Types.ObjectId;
  identifier: string;
  name: string;
  description: string;
  category: string;
  purpose: string;
  visibility: string;
  status: string;
  logoUrl?: string;
  ownerId: Types.ObjectId;
  createdBy: Types.ObjectId;
  memberCount: number;
  projectCount: number;
  createdAt: Date;
  updatedAt: Date;
  isDemo?: boolean;
}

const schema = new Schema<IWorkspace>(
  {
    identifier: { type: String, required: true, unique: true, uppercase: true, index: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    category: { type: String, enum: WORKSPACE_CATEGORIES, required: true },
    purpose: { type: String, enum: WORKSPACE_PURPOSES, required: true },
    visibility: { type: String, enum: WORKSPACE_VISIBILITIES, default: 'private' },
    status: { type: String, enum: WORKSPACE_STATUSES, default: 'active' },
    logoUrl: { type: String, trim: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    memberCount: { type: Number, default: 1, min: 0 },
    projectCount: { type: Number, default: 0, min: 0 },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

schema.index({ status: 1, updatedAt: -1 });
schema.index({ name: 'text', description: 'text' });

export default (mongoose.models.Workspace as mongoose.Model<IWorkspace>) ||
  mongoose.model<IWorkspace>('Workspace', schema);

import mongoose, { Schema, type Types } from 'mongoose';

export interface IDecisionPollOption {
  id: string;
  label: string;
  voterIds: Types.ObjectId[];
}

export interface IDecisionPoll {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  projectId?: Types.ObjectId;
  question: string;
  options: IDecisionPollOption[];
  status: 'open' | 'closed';
  closesAt?: Date;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const optionSchema = new Schema<IDecisionPollOption>(
  {
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true },
    voterIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { _id: false },
);

const schema = new Schema<IDecisionPoll>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project' },
    question: { type: String, required: true, trim: true, minlength: 4, maxlength: 300 },
    options: { type: [optionSchema], required: true },
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    closesAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

schema.index({ workspaceId: 1, status: 1, createdAt: -1 });

export default (mongoose.models.DecisionPoll as mongoose.Model<IDecisionPoll>) ||
  mongoose.model<IDecisionPoll>('DecisionPoll', schema);

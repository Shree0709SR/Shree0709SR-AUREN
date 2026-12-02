import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const authTokenSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: ['email_otp', 'sms_otp', 'password_reset'],
      required: true,
      index: true,
    },
    channelTarget: { type: String, required: true, trim: true },
    tokenHash: { type: String, required: true, index: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true, index: true },
    usedAt: { type: Date },
  },
  { timestamps: true }
);

authTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type IAuthToken = InferSchemaType<typeof authTokenSchema>;

const AuthTokenModel: Model<IAuthToken> =
  mongoose.models.AuthToken || mongoose.model<IAuthToken>('AuthToken', authTokenSchema);

export default AuthTokenModel;

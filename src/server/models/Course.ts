import mongoose, { Schema, type Types } from 'mongoose';

export interface ICourse {
  _id: Types.ObjectId;
  title: string;
  description: string;
  category: string;
  level: 'beginner' | 'intermediate' | 'expert';
  language: string;
  estimatedDuration: string;
  thumbnailUrl?: string;
  trailerUrl?: string;
  objectives: string[];
  prerequisites: string[];
  isFree: boolean;
  price: number;
  refundPolicy?: string;
  certificateEnabled: boolean;
  enrollmentLimit?: number;
  accessDurationDays?: number;
  instructorId: Types.ObjectId;
  instructorName: string;
  organization?: string;
  status: 'draft' | 'published';
  moduleCount: number;
  lessonCount: number;
  enrollmentCount: number;
  rating: number;
  reviewCount: number;
  createdAt: Date;
  updatedAt: Date;
  isFeatured?: boolean;
  isDemo?: boolean;
}

const courseSchema = new Schema<ICourse>(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 8000 },
    category: { type: String, required: true, trim: true, index: true },
    level: { type: String, enum: ['beginner', 'intermediate', 'expert'], default: 'beginner' },
    language: { type: String, default: 'English', trim: true },
    estimatedDuration: { type: String, default: '4 hours', trim: true },
    thumbnailUrl: { type: String, trim: true },
    trailerUrl: { type: String, trim: true },
    objectives: [{ type: String, trim: true }],
    prerequisites: [{ type: String, trim: true }],
    isFree: { type: Boolean, default: true },
    price: { type: Number, default: 0, min: 0 },
    refundPolicy: { type: String, trim: true },
    certificateEnabled: { type: Boolean, default: true },
    enrollmentLimit: { type: Number, min: 1 },
    accessDurationDays: { type: Number, min: 1 },
    instructorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    instructorName: { type: String, required: true },
    organization: { type: String, trim: true },
    status: { type: String, enum: ['draft', 'published'], default: 'published', index: true },
    moduleCount: { type: Number, default: 0, min: 0 },
    lessonCount: { type: Number, default: 0, min: 0 },
    enrollmentCount: { type: Number, default: 0, min: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false, index: true },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);
courseSchema.index({ title: 'text', description: 'text' });

export interface ICourseModule {
  _id: Types.ObjectId;
  courseId: Types.ObjectId;
  title: string;
  description: string;
  order: number;
  createdAt: Date;
}

const moduleSchema = new Schema<ICourseModule>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export interface ICourseLesson {
  _id: Types.ObjectId;
  courseId: Types.ObjectId;
  moduleId: Types.ObjectId;
  title: string;
  lessonType: 'video' | 'text' | 'pdf' | 'assignment' | 'quiz' | 'practice' | 'link';
  content: string;
  resourceUrl?: string;
  durationMinutes: number;
  order: number;
  isFreePreview: boolean;
  published: boolean;
  createdAt: Date;
}

const lessonSchema = new Schema<ICourseLesson>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    moduleId: { type: Schema.Types.ObjectId, ref: 'CourseModule', required: true },
    title: { type: String, required: true, trim: true },
    lessonType: { type: String, enum: ['video', 'text', 'pdf', 'assignment', 'quiz', 'practice', 'link'], default: 'video' },
    content: { type: String, default: '' },
    resourceUrl: { type: String, trim: true },
    durationMinutes: { type: Number, default: 10, min: 1 },
    order: { type: Number, default: 0 },
    isFreePreview: { type: Boolean, default: false },
    published: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export interface ICourseEnrollment {
  _id: Types.ObjectId;
  courseId: Types.ObjectId;
  userId: Types.ObjectId;
  paymentStatus: 'free' | 'pending' | 'paid' | 'failed';
  paymentProvider?: 'stripe';
  paymentSessionId?: string;
  amountPaid: number;
  completedLessonIds: Types.ObjectId[];
  lastLessonId?: Types.ObjectId;
  progressPercent: number;
  certificateIssuedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const enrollSchema = new Schema<ICourseEnrollment>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    paymentStatus: { type: String, enum: ['free', 'pending', 'paid', 'failed'], default: 'free' },
    paymentProvider: { type: String, enum: ['stripe'] },
    paymentSessionId: { type: String },
    amountPaid: { type: Number, default: 0 },
    completedLessonIds: [{ type: Schema.Types.ObjectId, ref: 'CourseLesson' }],
    lastLessonId: { type: Schema.Types.ObjectId, ref: 'CourseLesson' },
    progressPercent: { type: Number, default: 0, min: 0, max: 100 },
    certificateIssuedAt: { type: Date },
  },
  { timestamps: true },
);
enrollSchema.index({ courseId: 1, userId: 1 }, { unique: true });
enrollSchema.index({ userId: 1, paymentStatus: 1 });

export interface ICourseReview {
  _id: Types.ObjectId;
  courseId: Types.ObjectId;
  userId: Types.ObjectId;
  rating: number;
  comment: string;
  createdAt: Date;
}

const reviewSchema = new Schema<ICourseReview>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '', trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);
reviewSchema.index({ courseId: 1, userId: 1 }, { unique: true });

export const CourseModel =
  (mongoose.models.Course as mongoose.Model<ICourse>) || mongoose.model<ICourse>('Course', courseSchema);
export const CourseModuleModel =
  (mongoose.models.CourseModule as mongoose.Model<ICourseModule>) || mongoose.model<ICourseModule>('CourseModule', moduleSchema);
export const CourseLessonModel =
  (mongoose.models.CourseLesson as mongoose.Model<ICourseLesson>) || mongoose.model<ICourseLesson>('CourseLesson', lessonSchema);
export const CourseEnrollmentModel =
  (mongoose.models.CourseEnrollment as mongoose.Model<ICourseEnrollment>) || mongoose.model<ICourseEnrollment>('CourseEnrollment', enrollSchema);
export const CourseReviewModel =
  (mongoose.models.CourseReview as mongoose.Model<ICourseReview>) || mongoose.model<ICourseReview>('CourseReview', reviewSchema);

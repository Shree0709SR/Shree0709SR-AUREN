export type AIContextSection = 'home' | 'learning' | 'skills' | 'workspace' | 'hosting';

export interface AIConversationDTO {
  id: string;
  title: string;
  section: AIContextSection;
  contextId?: string;
  updatedAt: string;
  createdAt: string;
}

export interface AIMessageDTO {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  model?: string;
  createdAt: string;
}

export interface SkillOfferedItem {
  name: string;
  proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  years?: number;
}

export interface AvailabilitySlot {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
}

export interface UserProfileDTO {
  id: string;
  userId: string;
  name: string;
  email?: string;
  avatar?: string;
  headline: string;
  about: string;
  education: string;
  currentRole: string;
  city: string;
  skillsOffered: SkillOfferedItem[];
  skillsWanted: string[];
  experience: string;
  learningInterests: string[];
  availability: AvailabilitySlot[];
  preferredMethod: 'video' | 'chat' | 'hybrid';
  languages: string[];
  portfolioLinks: string[];
  sessionPreferences: string;
  completionScore: number;
  isExchangeReady: boolean;
  isVerified: boolean;
  activeSwapCount?: number;
  followerCount?: number;
  followingCount?: number;
  isFollowing?: boolean;
  connectionStatus?: 'none' | 'pending_sent' | 'pending_received' | 'connected';
}

export type LearningEventType = 'live_session' | 'webinar';
export type LearningEventAccess =
  | 'public'
  | 'restricted'
  | 'limited_seat'
  | 'selected_attendee'
  | 'followers_only';
export type LearningEventStatus = 'draft' | 'scheduled' | 'published' | 'live' | 'ended';
export type RegistrationStatus = 'pending' | 'approved' | 'rejected' | 'waitlisted';

export interface LearningEventDTO {
  id: string;
  eventType: LearningEventType;
  title: string;
  description: string;
  category: string;
  topic: string;
  audienceTag: 'technical' | 'professional' | 'student' | 'general';
  isWorkshop: boolean;
  isFree: boolean;
  price: number;
  coverImage?: string;
  promoVideoUrl?: string;
  language: string;
  objectives: string[];
  prerequisites: string[];
  agenda: string[];
  tags: string[];
  organizer: {
    userId: string;
    name: string;
    organization?: string;
    email?: string;
    bio?: string;
    coHosts?: string[];
  };
  speakers: Array<{ name: string; role: string; bio?: string }>;
  startsAt: string;
  endsAt: string;
  timeZone: string;
  registrationOpensAt?: string;
  registrationClosesAt?: string;
  accessType: LearningEventAccess;
  maxParticipants: number;
  registrationRequired: boolean;
  approvalRequired: boolean;
  studentOnly: boolean;
  requiredSkills: string[];
  allowedOrganizations: string[];
  customQuestions: string[];
  waitlistEnabled: boolean;
  moderation: {
    requireCamera: boolean;
    requireMic: boolean;
    allowScreenShare: boolean;
    allowChat: boolean;
  };
  status: LearningEventStatus;
  livekitRoomName: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  registrationCount: number;
  myRegistrationStatus?: RegistrationStatus | null;
  isSaved?: boolean;
  isLiked?: boolean;
  isOrganizer?: boolean;
  canJoinNow?: boolean;
  createdAt: string;
}

export interface CourseDTO {
  id: string;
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
  instructor: {
    userId: string;
    name: string;
    organization?: string;
  };
  status: 'draft' | 'published';
  moduleCount: number;
  lessonCount: number;
  enrollmentCount: number;
  rating: number;
  reviewCount: number;
  isEnrolled?: boolean;
  progressPercent?: number;
  createdAt: string;
}

export interface PostDTO {
  id: string;
  author: {
    id: string;
    name: string;
    headline?: string;
    avatar?: string;
    isVerified?: boolean;
    isDemo?: boolean;
  };
  title?: string;
  content: string;
  category: string;
  hashtags: string[];
  externalUrl?: string;
  visibility: 'public' | 'followers' | 'connections' | 'private';
  isDemo?: boolean;
  media: Array<{ url: string; mimeType: string; name: string; kind: 'image' | 'video' }>;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  isLiked: boolean;
  isSaved: boolean;
  isFollowingAuthor: boolean;
  isConnectedAuthor?: boolean;
  createdAt: string;
}

export interface SwapRequestDTO {
  id: string;
  sender: { id: string; name: string; headline?: string; avatar?: string };
  receiver: { id: string; name: string; headline?: string; avatar?: string };
  teachSkill: string;
  learnSkill: string;
  format: 'video' | 'chat' | 'hybrid';
  proposedAvailability: string;
  message?: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  swapId?: string;
  createdAt: string;
}

export interface SkillSwapDTO {
  id: string;
  participants: Array<{ id: string; name: string; headline?: string; avatar?: string }>;
  partner: { id: string; name: string; headline?: string; avatar?: string };
  myTeachSkill: string;
  myLearnSkill: string;
  format: 'video' | 'chat' | 'hybrid';
  agreementSummary: string;
  status: 'active' | 'completed' | 'cancelled';
  completionConfirmedBy: string[];
  nextSession?: SwapSessionDTO | null;
  createdAt: string;
}

export interface SwapSessionDTO {
  id: string;
  swapId: string;
  proposerId: string;
  startsAt: string;
  endsAt: string;
  recurrence: 'one_time' | 'daily' | 'weekly';
  status: 'proposed' | 'confirmed' | 'reschedule_requested' | 'cancelled' | 'completed';
  livekitRoomName: string;
  notes?: string;
  canJoinNow: boolean;
  ratings: Array<{
    userId: string;
    rating: number;
    feedback: string;
    skillsLearned: string;
    nextSuggestions: string;
  }>;
  createdAt: string;
}

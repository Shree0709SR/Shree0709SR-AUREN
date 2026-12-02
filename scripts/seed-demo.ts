import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import type { Types } from 'mongoose';
import { connectToDatabase, disconnectFromDatabase } from '../src/server/db/connection';
import AIConversationModel from '../src/server/models/AIConversation';
import AIMessageModel from '../src/server/models/AIMessage';
import AnnouncementModel from '../src/server/models/Announcement';
import ConnectionModel from '../src/server/models/Connection';
import {
  CourseEnrollmentModel,
  CourseLessonModel,
  CourseModel,
  CourseModuleModel,
} from '../src/server/models/Course';
import DirectMessageModel from '../src/server/models/DirectMessage';
import LearningEventModel from '../src/server/models/LearningEvent';
import { EventRegistrationModel } from '../src/server/models/EventRegistration';
import MeetingModel from '../src/server/models/Meeting';
import NotificationModel from '../src/server/models/Notification';
import PostModel from '../src/server/models/Post';
import ProjectModel from '../src/server/models/Project';
import ProjectStageModel from '../src/server/models/ProjectStage';
import SkillExchangeRequestModel from '../src/server/models/SkillExchangeRequest';
import SkillSwapModel from '../src/server/models/SkillSwap';
import SwapSessionModel from '../src/server/models/SwapSession';
import TaskModel from '../src/server/models/Task';
import UserModel from '../src/server/models/User';
import UserFollowModel from '../src/server/models/UserFollow';
import UserProfileModel from '../src/server/models/UserProfile';
import WorkspaceMembershipModel from '../src/server/models/WorkspaceMembership';
import WorkspaceModel from '../src/server/models/Workspace';

function loadEnv() {
  for (const name of ['.env.local', '.env']) {
    const envPath = path.resolve(process.cwd(), name);
    if (!fs.existsSync(envPath)) continue;
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!m) continue;
      const current = process.env[m[1]];
      if (current === undefined || (m[1] === 'MONGODB_URI' && current.includes('<cluster>'))) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
      }
    }
  }
}

loadEnv();

const PRESENTER_EMAIL = (process.env.DEMO_USER_EMAIL || 'presenter@auren.demo').toLowerCase();
const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || process.env.DEMO_PASSWORD || 'Demo@12345';

interface DemoAccountSpec {
  key: string;
  name: string;
  email: string;
  phone?: string;
  role: 'personal' | 'educator' | 'company_admin' | 'advertiser';
  headline: string;
  city: string;
  avatar: string;
  skillsOffered: Array<{ name: string; proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert'; years: number }>;
  skillsWanted: string[];
  bio: string;
}

const ACCOUNTS: DemoAccountSpec[] = [
  {
    key: 'presenter',
    name: 'Growly Presenter',
    email: PRESENTER_EMAIL,
    phone: '+919876543200',
    role: 'personal',
    headline: 'Final-Year CSE Builder · Full-Stack Next.js, TypeScript & AI Systems',
    city: 'Bengaluru',
    avatar: '/demo-assets/avatar-presenter.svg',
    skillsOffered: [
      { name: 'Next.js & React', proficiency: 'expert', years: 3 },
      { name: 'TypeScript', proficiency: 'advanced', years: 3 },
      { name: 'MongoDB Atlas', proficiency: 'advanced', years: 2 },
    ],
    skillsWanted: ['System Design', 'Kubernetes', 'UI/UX Prototyping', 'Applied LLM Evaluation'],
    bio: 'Leading the AUREN academic presentation workspace and collaborating across full-stack, AI, and design disciplines.',
  },
  {
    key: 'rahul',
    name: 'Rahul Sharma',
    email: 'rahul@auren.demo',
    phone: '+919876543201',
    role: 'company_admin',
    headline: 'Engineering Lead · Distributed Systems & Cloud Architecture',
    city: 'Hyderabad',
    avatar: '/demo-assets/avatar-rahul.svg',
    skillsOffered: [
      { name: 'System Design', proficiency: 'expert', years: 6 },
      { name: 'Kubernetes', proficiency: 'expert', years: 5 },
    ],
    skillsWanted: ['Next.js 16', 'Gemini API'],
    bio: 'Mentoring capstone teams on scalable cloud backends and production observability.',
  },
  {
    key: 'priya',
    name: 'Priya Nair',
    email: 'priya@auren.demo',
    phone: '+919876543202',
    role: 'educator',
    headline: 'AI & ML Educator · Prompt Engineering & Evaluation',
    city: 'Kochi',
    avatar: '/demo-assets/avatar-priya.svg',
    skillsOffered: [
      { name: 'Applied LLM Evaluation', proficiency: 'expert', years: 4 },
      { name: 'Python & FastAPI', proficiency: 'expert', years: 5 },
    ],
    skillsWanted: ['React Server Components', 'Product Strategy'],
    bio: 'Designing hands-on AI & Python courses for university developers and early-career engineers.',
  },
  {
    key: 'arjun',
    name: 'Arjun Kumar',
    email: 'arjun@auren.demo',
    phone: '+919876543203',
    role: 'personal',
    headline: 'Product Designer · Design Systems & Figma',
    city: 'Pune',
    avatar: '/demo-assets/avatar-arjun.svg',
    skillsOffered: [
      { name: 'UI/UX Prototyping', proficiency: 'expert', years: 4 },
      { name: 'Design Systems', proficiency: 'advanced', years: 3 },
    ],
    skillsWanted: ['TypeScript', 'CSS Grid & Motion'],
    bio: 'Crafting accessible SaaS interfaces and collaborating with student founders.',
  },
  {
    key: 'ananya',
    name: 'Ananya Rao',
    email: 'ananya@auren.demo',
    role: 'personal',
    headline: 'Data Engineer · ETL Pipelines & Analytics',
    city: 'Chennai',
    avatar: '/demo-assets/avatar-ananya.svg',
    skillsOffered: [
      { name: 'PostgreSQL & Indexing', proficiency: 'advanced', years: 3 },
      { name: 'Python Data Pipelines', proficiency: 'advanced', years: 3 },
    ],
    skillsWanted: ['MongoDB Aggregation', 'Docker'],
    bio: 'Building clean analytical pipelines and sharing SQL/NoSQL modeling tips.',
  },
  {
    key: 'kiran',
    name: 'Kiran Reddy',
    email: 'kiran@auren.demo',
    role: 'personal',
    headline: 'Mobile & WebRTC Developer · LiveKit & React Native',
    city: 'Bengaluru',
    avatar: '/demo-assets/avatar-kiran.svg',
    skillsOffered: [
      { name: 'WebRTC & LiveKit', proficiency: 'advanced', years: 3 },
      { name: 'React Native', proficiency: 'advanced', years: 3 },
    ],
    skillsWanted: ['Next.js App Router', 'GraphQL'],
    bio: 'Exploring real-time audio/video rooms and low-latency collaboration.',
  },
  {
    key: 'meera',
    name: 'Meera Iyer',
    email: 'meera@auren.demo',
    role: 'educator',
    headline: 'DevOps Instructor · CI/CD, Terraform & Observability',
    city: 'Mumbai',
    avatar: '/demo-assets/avatar-meera.svg',
    skillsOffered: [
      { name: 'Docker & CI/CD', proficiency: 'expert', years: 5 },
      { name: 'Terraform', proficiency: 'advanced', years: 4 },
    ],
    skillsWanted: ['AI Observability'],
    bio: 'Teaching cloud automation and reliability engineering.',
  },
  {
    key: 'vikram',
    name: 'Vikram Patel',
    email: 'vikram@auren.demo',
    role: 'personal',
    headline: 'Security Analyst · AppSec & OAuth2 Flows',
    city: 'Ahmedabad',
    avatar: '/demo-assets/avatar-vikram.svg',
    skillsOffered: [
      { name: 'OAuth 2.0 & JWT Security', proficiency: 'advanced', years: 4 },
      { name: 'API Penetration Testing', proficiency: 'advanced', years: 3 },
    ],
    skillsWanted: ['Next.js Middleware'],
    bio: 'Reviewing authentication flows, session hardening, and RBAC models.',
  },
  {
    key: 'neha',
    name: 'Neha Singh',
    email: 'neha@auren.demo',
    role: 'personal',
    headline: 'Technical Writer · API Docs & Developer Advocacy',
    city: 'Delhi',
    avatar: '/demo-assets/avatar-neha.svg',
    skillsOffered: [
      { name: 'Technical Documentation', proficiency: 'expert', years: 4 },
      { name: 'Developer Relations', proficiency: 'advanced', years: 3 },
    ],
    skillsWanted: ['TypeScript', 'Git Workflows'],
    bio: 'Helping engineering teams write clear docs and launch demos.',
  },
  {
    key: 'innovations',
    name: 'AUREN Innovations',
    email: 'innovations@auren.demo',
    role: 'advertiser',
    headline: 'Official Academic & Industry Learning Partner',
    city: 'Bengaluru',
    avatar: '/demo-assets/avatar-innovations.svg',
    skillsOffered: [
      { name: 'Capstone Mentorship', proficiency: 'expert', years: 5 },
    ],
    skillsWanted: ['Student Research Collaborations'],
    bio: 'Sponsoring open workshops, hackathons, and skill-exchange cohorts.',
  },
];

async function upsertDemoData() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed demo data when NODE_ENV=production.');
  }

  await connectToDatabase();
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const userMap = new Map<string, Types.ObjectId>();

  for (const acc of ACCOUNTS) {
    const user = await UserModel.findOneAndUpdate(
      { email: acc.email },
      {
        $set: {
          name: acc.name,
          email: acc.email,
          ...(acc.phone ? { phone: acc.phone } : {}),
          passwordHash,
          role: acc.role,
          headline: acc.headline,
          city: acc.city,
          avatar: acc.avatar,
          isVerified: true,
          emailVerified: true,
          phoneVerified: Boolean(acc.phone),
          swapCredits: acc.key === 'presenter' ? 12 : 8,
          profileStrength: 92,
          onboardingComplete: true,
          intent: 'Collaborate, teach, and learn through verified skill exchange',
          isDemo: true,
        },
      },
      { upsert: true, new: true }
    );
    userMap.set(acc.key, user._id);

    await UserProfileModel.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          userId: user._id,
          intro: acc.bio,
          skillsOffered: acc.skillsOffered,
          skillsWanted: acc.skillsWanted,
          experience: acc.headline,
          learningInterests: acc.skillsWanted,
          availability: [
            { day: 'Tue', startTime: '18:00', endTime: '20:00' },
            { day: 'Sat', startTime: '10:00', endTime: '13:00' },
          ],
          preferredMethod: 'hybrid',
          languages: ['English', 'Hindi'],
          portfolioLinks: ['https://github.com/Shree0709SR-AUREN'],
          sessionPreferences: '60-minute structured screen-share + hands-on review',
          completionScore: 95,
          exchangeEnabled: acc.key !== 'neha',
          isExchangeReady: acc.key !== 'neha',
          isDemo: true,
        },
      },
      { upsert: true, new: true }
    );
  }

  const presenterId = userMap.get('presenter')!;
  const rahulId = userMap.get('rahul')!;
  const priyaId = userMap.get('priya')!;
  const arjunId = userMap.get('arjun')!;
  const ananyaId = userMap.get('ananya')!;
  const kiranId = userMap.get('kiran')!;
  const meeraId = userMap.get('meera')!;
  const vikramId = userMap.get('vikram')!;
  const innovationsId = userMap.get('innovations')!;

  // Social Follows (note: Meera & Innovations are followed only, NOT connected)
  const followPairs: Array<[Types.ObjectId, Types.ObjectId]> = [
    [presenterId, rahulId],
    [presenterId, priyaId],
    [presenterId, ananyaId],
    [presenterId, meeraId],
    [presenterId, innovationsId],
    [rahulId, presenterId],
    [priyaId, presenterId],
    [arjunId, presenterId],
  ];
  for (const [followerId, followingId] of followPairs) {
    await UserFollowModel.findOneAndUpdate(
      { followerId, followingId },
      { $set: { followerId, followingId } },
      { upsert: true }
    );
  }

  // Mutual Connections vs Pending (pairKey is sorted user IDs)
  const pairKeyFor = (a: Types.ObjectId, b: Types.ObjectId) => [String(a), String(b)].sort().join(':');
  const acceptedPeers = [rahulId, priyaId, arjunId, ananyaId];
  for (const peerId of acceptedPeers) {
    const pairKey = pairKeyFor(presenterId, peerId);
    await ConnectionModel.findOneAndUpdate(
      { pairKey },
      { $set: { requesterId: presenterId, recipientId: peerId, pairKey, status: 'accepted', respondedAt: new Date() } },
      { upsert: true }
    );
  }
  const kiranPair = pairKeyFor(kiranId, presenterId);
  await ConnectionModel.findOneAndUpdate(
    { pairKey: kiranPair },
    { $set: { requesterId: kiranId, recipientId: presenterId, pairKey: kiranPair, status: 'pending' } },
    { upsert: true }
  );
  const vikramPair = pairKeyFor(presenterId, vikramId);
  await ConnectionModel.findOneAndUpdate(
    { pairKey: vikramPair },
    { $set: { requesterId: presenterId, recipientId: vikramId, pairKey: vikramPair, status: 'pending' } },
    { upsert: true }
  );

  // Direct Messages (only between mutually connected users)
  const dmSeeds = [
    {
      senderId: rahulId,
      recipientId: presenterId,
      content: 'Hey! Reviewed the AUREN Capstone architecture diagram — MongoDB segregation looks super clean.',
    },
    {
      senderId: presenterId,
      recipientId: rahulId,
      content: 'Thanks Rahul! Let us walk through the live demo checklist in our workspace today.',
    },
    {
      senderId: priyaId,
      recipientId: presenterId,
      content: 'Excited for the Agentic AI webinar! Slides and Gemini eval prompts are ready.',
    },
    {
      senderId: arjunId,
      recipientId: presenterId,
      content: 'Updated the course card layout to highlight learning outcomes before pricing.',
    },
  ];
  for (const dm of dmSeeds) {
    await DirectMessageModel.findOneAndUpdate(
      { senderId: dm.senderId, recipientId: dm.recipientId, content: dm.content },
      { $set: { ...dm, isRead: false, isDemo: true } },
      { upsert: true }
    );
  }

  // 12+ Rich Demo Posts
  const postSeeds = [
    {
      authorId: presenterId,
      category: 'announcement',
      visibility: 'public' as const,
      content: 'Presenting our final-year CSE platform AUREN: full-stack Next.js 16 + MongoDB Atlas with segregated backend services, LiveKit video rooms, and Gemini AI guidance. #AUREN #NextJS #MongoDB',
      media: [{ url: '/demo-assets/post-architecture.svg', mimeType: 'image/svg+xml', name: 'architecture.svg', kind: 'image' as const }],
      likeCount: 28,
      commentCount: 6,
    },
    {
      authorId: rahulId,
      category: 'workspace',
      visibility: 'public' as const,
      content: 'Sprint 4 milestone completed ahead of schedule in AUREN Capstone Collaboration! All RBAC checks and dependency graphs passed verification. #Workspace #Engineering',
      media: [{ url: '/demo-assets/post-sprint-board.svg', mimeType: 'image/svg+xml', name: 'sprint-board.svg', kind: 'image' as const }],
      likeCount: 19,
      commentCount: 4,
    },
    {
      authorId: priyaId,
      category: 'webinar',
      visibility: 'public' as const,
      content: 'Hosting an upcoming webinar on Building Agentic AI Workflows with Gemini API! Reserve your seat in the Learn tab. #GeminiAI #Webinar',
      media: [{ url: '/demo-assets/poster-webinar-ai.svg', mimeType: 'image/svg+xml', name: 'webinar-ai.svg', kind: 'image' as const }],
      likeCount: 34,
      commentCount: 8,
    },
    {
      authorId: innovationsId,
      category: 'course',
      visibility: 'public' as const,
      content: 'New FREE course live: TypeScript & Clean Architecture Essentials. Structured modules with hands-on exercises and zero paywall. #TypeScript #FreeCourse',
      media: [{ url: '/demo-assets/cover-course-ts.svg', mimeType: 'image/svg+xml', name: 'course-ts.svg', kind: 'image' as const }],
      likeCount: 41,
      commentCount: 9,
    },
    {
      authorId: arjunId,
      category: 'skills',
      visibility: 'public' as const,
      content: 'Looking to swap UI/UX Design System reviews for TypeScript & Next.js App Router mentoring! Check my Skills profile. #SkillSwap #DesignSystems',
      media: [],
      likeCount: 15,
      commentCount: 3,
    },
    {
      authorId: meeraId,
      category: 'learning',
      visibility: 'followers' as const,
      content: 'Follower-only notes: How we cut Docker build times by 60% using multi-stage caching and pnpm/npm layer optimization. #DevOps #Learning',
      media: [],
      likeCount: 22,
      commentCount: 5,
    },
    {
      authorId: ananyaId,
      category: 'update',
      visibility: 'connections' as const,
      content: 'Connections-only update: Sharing our MongoDB Atlas compound indexing checklist for high-read feed endpoints. #MongoDB #Backend',
      media: [],
      likeCount: 14,
      commentCount: 2,
    },
    {
      authorId: kiranId,
      category: 'learning',
      visibility: 'public' as const,
      content: 'Testing LiveKit WebRTC rooms with adaptive bitrate for low-bandwidth student workshops. Smooth audio even at 3G speeds! #LiveKit #WebRTC',
      media: [],
      likeCount: 17,
      commentCount: 3,
    },
    {
      authorId: vikramId,
      category: 'update',
      visibility: 'public' as const,
      content: 'Security reminder: Always hash OTPs and password reset tokens with HMAC-SHA256 before persisting to the database, and enforce attempt limits. #AppSec',
      media: [],
      likeCount: 26,
      commentCount: 4,
    },
    {
      authorId: priyaId,
      category: 'course',
      visibility: 'public' as const,
      content: 'Python for Backend & AI Engineers (Free Track) is now open for enrollment — covers FastAPI, async patterns, and structured LLM outputs. #Python #AI',
      media: [{ url: '/demo-assets/cover-course-python.svg', mimeType: 'image/svg+xml', name: 'course-python.svg', kind: 'image' as const }],
      likeCount: 31,
      commentCount: 7,
    },
    {
      authorId: rahulId,
      category: 'webinar',
      visibility: 'public' as const,
      content: 'Join our Cloud-Native Microservices & Kubernetes live session this week — we will debug real production telemetry traces. #Kubernetes #Cloud',
      media: [{ url: '/demo-assets/poster-webinar-cloud.svg', mimeType: 'image/svg+xml', name: 'webinar-cloud.svg', kind: 'image' as const }],
      likeCount: 21,
      commentCount: 4,
    },
    {
      authorId: presenterId,
      category: 'achievement',
      visibility: 'public' as const,
      content: 'Completed our 1-on-1 Skill Swap on System Design with Rahul Sharma and earned verified feedback on AUREN! #SkillExchange #Milestone',
      media: [],
      likeCount: 29,
      commentCount: 5,
    },
  ];

  for (const p of postSeeds) {
    await PostModel.findOneAndUpdate(
      { authorId: p.authorId, content: p.content },
      {
        $set: {
          ...p,
          hashtags: (p.content.match(/#([A-Za-z0-9_]+)/g) ?? []).map((t) => t.slice(1).toLowerCase()),
          isDemo: true,
        },
      },
      { upsert: true }
    );
  }

  // Skill Exchange Requests & Swaps (2 active, 1 completed, 2 incoming pending, 1 sent pending)
  const acceptedReq1 = await SkillExchangeRequestModel.findOneAndUpdate(
    { senderId: presenterId, receiverId: rahulId, teachSkill: 'Next.js & React' },
    {
      $set: {
        senderId: presenterId,
        receiverId: rahulId,
        teachSkill: 'Next.js & React',
        learnSkill: 'Kubernetes',
        format: 'video',
        proposedAvailability: 'Tue 18:00-19:00',
        message: 'Capstone architecture & Kubernetes swap.',
        status: 'accepted',
        isDemo: true,
      },
    },
    { upsert: true, new: true }
  );

  const acceptedReq2 = await SkillExchangeRequestModel.findOneAndUpdate(
    { senderId: presenterId, receiverId: arjunId, teachSkill: 'TypeScript' },
    {
      $set: {
        senderId: presenterId,
        receiverId: arjunId,
        teachSkill: 'TypeScript',
        learnSkill: 'UI/UX Prototyping',
        format: 'hybrid',
        proposedAvailability: 'Sat 11:00-12:00',
        message: 'TypeScript <-> UI/UX Design Systems swap.',
        status: 'accepted',
        isDemo: true,
      },
    },
    { upsert: true, new: true }
  );

  const acceptedReq3 = await SkillExchangeRequestModel.findOneAndUpdate(
    { senderId: presenterId, receiverId: ananyaId, teachSkill: 'MongoDB Atlas' },
    {
      $set: {
        senderId: presenterId,
        receiverId: ananyaId,
        teachSkill: 'MongoDB Atlas',
        learnSkill: 'PostgreSQL & Indexing',
        format: 'video',
        proposedAvailability: 'Sun 10:00-11:00',
        message: 'Database indexing deep dive.',
        status: 'accepted',
        isDemo: true,
      },
    },
    { upsert: true, new: true }
  );

  const activeSwap1 = await SkillSwapModel.findOneAndUpdate(
    { requestId: acceptedReq1._id },
    {
      $set: {
        requestId: acceptedReq1._id,
        participantIds: [presenterId, rahulId],
        initiatorId: presenterId,
        partnerId: rahulId,
        initiatorTeaches: 'Next.js & React',
        partnerTeaches: 'Kubernetes',
        format: 'video',
        agreementSummary: 'Next.js App Router <-> Kubernetes & Cloud Architecture',
        status: 'active',
        completionConfirmedBy: [],
        isDemo: true,
      },
    },
    { upsert: true, new: true }
  );

  const activeSwap2 = await SkillSwapModel.findOneAndUpdate(
    { requestId: acceptedReq2._id },
    {
      $set: {
        requestId: acceptedReq2._id,
        participantIds: [presenterId, arjunId],
        initiatorId: presenterId,
        partnerId: arjunId,
        initiatorTeaches: 'TypeScript',
        partnerTeaches: 'UI/UX Prototyping',
        format: 'hybrid',
        agreementSummary: 'TypeScript Patterns <-> UI/UX Design Systems',
        status: 'active',
        completionConfirmedBy: [],
        isDemo: true,
      },
    },
    { upsert: true, new: true }
  );

  await SkillSwapModel.findOneAndUpdate(
    { requestId: acceptedReq3._id },
    {
      $set: {
        requestId: acceptedReq3._id,
        participantIds: [presenterId, ananyaId],
        initiatorId: presenterId,
        partnerId: ananyaId,
        initiatorTeaches: 'MongoDB Atlas',
        partnerTeaches: 'PostgreSQL & Indexing',
        format: 'video',
        agreementSummary: 'MongoDB Atlas <-> PostgreSQL Indexing (Completed)',
        status: 'completed',
        completionConfirmedBy: [presenterId, ananyaId],
        completedAt: new Date(Date.now() - 3 * 24 * 3600 * 1000),
        isDemo: true,
      },
    },
    { upsert: true, new: true }
  );

  const futureStart = new Date(Date.now() + 2 * 24 * 3600 * 1000);
  const futureEnd = new Date(futureStart.getTime() + 60 * 60 * 1000);
  await SwapSessionModel.findOneAndUpdate(
    { swapId: activeSwap1._id, notes: 'Kubernetes Deployment & Ingress Walkthrough' },
    {
      $set: {
        swapId: activeSwap1._id,
        participantIds: [presenterId, rahulId],
        proposerId: rahulId,
        startsAt: futureStart,
        endsAt: futureEnd,
        recurrence: 'weekly',
        status: 'confirmed',
        livekitRoomName: `auren-swap-${String(activeSwap1._id).slice(-8)}`,
        notes: 'Kubernetes Deployment & Ingress Walkthrough',
      },
    },
    { upsert: true }
  );

  await SwapSessionModel.findOneAndUpdate(
    { swapId: activeSwap2._id, notes: 'Component Token Audit & Accessibility Review' },
    {
      $set: {
        swapId: activeSwap2._id,
        participantIds: [presenterId, arjunId],
        proposerId: presenterId,
        startsAt: new Date(Date.now() + 4 * 24 * 3600 * 1000),
        endsAt: new Date(Date.now() + 4 * 24 * 3600 * 1000 + 60 * 60 * 1000),
        recurrence: 'one_time',
        status: 'proposed',
        livekitRoomName: `auren-swap-${String(activeSwap2._id).slice(-8)}`,
        notes: 'Component Token Audit & Accessibility Review',
      },
    },
    { upsert: true }
  );

  // Incoming & Sent Pending Swap Requests
  await SkillExchangeRequestModel.findOneAndUpdate(
    { senderId: priyaId, receiverId: presenterId, teachSkill: 'Applied LLM Evaluation' },
    {
      $set: {
        senderId: priyaId,
        receiverId: presenterId,
        teachSkill: 'Applied LLM Evaluation',
        learnSkill: 'Next.js & React',
        format: 'video',
        proposedAvailability: 'Sat 10:00-11:30',
        message: 'Would love to swap LLM eval harnesses for Next.js App Router tips!',
        status: 'pending',
        isDemo: true,
      },
    },
    { upsert: true }
  );
  await SkillExchangeRequestModel.findOneAndUpdate(
    { senderId: kiranId, receiverId: presenterId, teachSkill: 'WebRTC & LiveKit' },
    {
      $set: {
        senderId: kiranId,
        receiverId: presenterId,
        teachSkill: 'WebRTC & LiveKit',
        learnSkill: 'MongoDB Atlas',
        format: 'video',
        proposedAvailability: 'Tue 18:00-19:00',
        message: 'Happy to share LiveKit room tuning in exchange for MongoDB indexing.',
        status: 'pending',
        isDemo: true,
      },
    },
    { upsert: true }
  );
  await SkillExchangeRequestModel.findOneAndUpdate(
    { senderId: presenterId, receiverId: vikramId, teachSkill: 'TypeScript' },
    {
      $set: {
        senderId: presenterId,
        receiverId: vikramId,
        teachSkill: 'TypeScript',
        learnSkill: 'OAuth 2.0 & JWT Security',
        format: 'hybrid',
        proposedAvailability: 'Sun 11:00-12:00',
        message: 'Interested in reviewing our OAuth 2.0 callback hardening together.',
        status: 'pending',
        isDemo: true,
      },
    },
    { upsert: true }
  );

  // Learning Events: 3+ Webinars, 1 Live Event, 2 Technical Workshops
  const now = Date.now();
  const eventSeeds = [
    {
      title: 'Building Agentic AI Workflows with Gemini API',
      eventType: 'webinar' as const,
      description: 'Deep dive into tool calling, structured outputs, rate-limit handling, and safe server-side Gemini integrations.',
      category: 'AI & ML',
      topic: 'Agentic AI',
      audienceTag: 'technical' as const,
      isWorkshop: false,
      isFree: true,
      price: 0,
      coverImage: '/demo-assets/poster-webinar-ai.svg',
      organizer: { userId: priyaId, name: 'Priya Nair', organization: 'AUREN AI Guild' },
      startsAt: new Date(now + 2 * 24 * 3600 * 1000),
      endsAt: new Date(now + 2 * 24 * 3600 * 1000 + 90 * 60 * 1000),
      status: 'published' as const,
      livekitRoomName: 'auren-demo-webinar-ai',
      registrationCount: 48,
      likeCount: 36,
      regStatus: 'approved' as const,
    },
    {
      title: 'Cloud-Native Microservices & Kubernetes',
      eventType: 'webinar' as const,
      description: 'Learn service discovery, autoscaling, zero-downtime rollouts, and production observability.',
      category: 'Cloud & DevOps',
      topic: 'Kubernetes',
      audienceTag: 'professional' as const,
      isWorkshop: false,
      isFree: true,
      price: 0,
      coverImage: '/demo-assets/poster-webinar-cloud.svg',
      organizer: { userId: rahulId, name: 'Rahul Sharma', organization: 'CloudScale' },
      startsAt: new Date(now + 4 * 24 * 3600 * 1000),
      endsAt: new Date(now + 4 * 24 * 3600 * 1000 + 90 * 60 * 1000),
      status: 'published' as const,
      livekitRoomName: 'auren-demo-webinar-cloud',
      registrationCount: 62,
      likeCount: 42,
      regStatus: 'pending' as const,
    },
    {
      title: 'Design Systems for Modern SaaS',
      eventType: 'webinar' as const,
      description: 'Build accessible design tokens, component contracts, and multi-theme UI systems.',
      category: 'Design',
      topic: 'UI/UX',
      audienceTag: 'professional' as const,
      isWorkshop: false,
      isFree: false,
      price: 299,
      coverImage: '/demo-assets/poster-webinar-uiux.svg',
      organizer: { userId: arjunId, name: 'Arjun Kumar', organization: 'PixelCraft' },
      startsAt: new Date(now + 6 * 24 * 3600 * 1000),
      endsAt: new Date(now + 6 * 24 * 3600 * 1000 + 75 * 60 * 1000),
      status: 'published' as const,
      livekitRoomName: 'auren-demo-webinar-uiux',
      registrationCount: 39,
      likeCount: 27,
      regStatus: 'waitlisted' as const,
    },
    {
      title: 'Live Q&A: Full-Stack Next.js 16 Architecture',
      eventType: 'live_session' as const,
      description: 'Live interactive session covering App Router, MongoDB Atlas, RBAC, and deployment checklists.',
      category: 'Web Engineering',
      topic: 'Next.js 16',
      audienceTag: 'technical' as const,
      isWorkshop: false,
      isFree: true,
      price: 0,
      coverImage: '/demo-assets/post-architecture.svg',
      organizer: { userId: presenterId, name: 'AUREN Presenter', organization: 'AUREN Capstone' },
      startsAt: new Date(now - 15 * 60 * 1000),
      endsAt: new Date(now + 75 * 60 * 1000),
      status: 'live' as const,
      livekitRoomName: 'auren-demo-live-qa',
      registrationCount: 54,
      likeCount: 45,
      regStatus: null,
    },
    {
      title: 'Hands-On TypeScript & Mongoose Patterns Workshop',
      eventType: 'webinar' as const,
      description: 'Technical workshop on type-safe Zod validation, Mongoose lean queries, and clean DTO serialization.',
      category: 'Web Engineering',
      topic: 'TypeScript',
      audienceTag: 'technical' as const,
      isWorkshop: true,
      isFree: true,
      price: 0,
      coverImage: '/demo-assets/poster-workshop-fullstack.svg',
      organizer: { userId: innovationsId, name: 'AUREN Innovations', organization: 'AUREN Labs' },
      startsAt: new Date(now + 7 * 24 * 3600 * 1000),
      endsAt: new Date(now + 7 * 24 * 3600 * 1000 + 120 * 60 * 1000),
      status: 'published' as const,
      livekitRoomName: 'auren-demo-workshop-ts',
      registrationCount: 70,
      likeCount: 51,
      regStatus: 'rejected' as const,
    },
    {
      title: 'Real-Time WebRTC with LiveKit Technical Workshop',
      eventType: 'webinar' as const,
      description: 'Build low-latency rooms, token minting routes, and participant controls.',
      category: 'Web Engineering',
      topic: 'LiveKit',
      audienceTag: 'technical' as const,
      isWorkshop: true,
      isFree: true,
      price: 0,
      coverImage: '/demo-assets/poster-workshop-fullstack.svg',
      organizer: { userId: kiranId, name: 'Kiran Reddy', organization: 'StreamLab' },
      startsAt: new Date(now + 9 * 24 * 3600 * 1000),
      endsAt: new Date(now + 9 * 24 * 3600 * 1000 + 120 * 60 * 1000),
      status: 'published' as const,
      livekitRoomName: 'auren-demo-workshop-livekit',
      registrationCount: 44,
      likeCount: 33,
      regStatus: null,
    },
  ];

  for (const ev of eventSeeds) {
    const { regStatus, ...eventFields } = ev;
    const savedEv = await LearningEventModel.findOneAndUpdate(
      { title: ev.title },
      {
        $set: {
          ...eventFields,
          timeZone: 'Asia/Kolkata',
          language: 'English',
          accessType: 'public',
          maxParticipants: 200,
          registrationRequired: true,
          approvalRequired: regStatus === 'pending' || regStatus === 'rejected',
          waitlistEnabled: true,
          objectives: ['Understand core architecture', 'Apply patterns in real projects'],
          prerequisites: ['Basic JavaScript or Python'],
          agenda: ['Introduction & Architecture', 'Live Walkthrough', 'Q&A'],
          tags: [ev.topic.toLowerCase(), ev.category.toLowerCase()],
          isFeatured: !ev.isWorkshop,
          isDemo: true,
        },
      },
      { upsert: true, new: true }
    );

    if (regStatus) {
      await EventRegistrationModel.findOneAndUpdate(
        { eventId: savedEv._id, userId: presenterId },
        {
          $set: {
            eventId: savedEv._id,
            userId: presenterId,
            status: regStatus,
            answers: [],
            attended: false,
          },
        },
        { upsert: true }
      );
    }
  }

  // 4 Courses (2 Free shown first, 2 Paid)
  const courseSeeds = [
    {
      title: 'TypeScript & Clean Architecture Essentials',
      description: 'Master strict TypeScript, Zod validation, and layered service architecture for maintainable full-stack apps.',
      category: 'Web Engineering',
      level: 'beginner' as const,
      estimatedDuration: '4h 30m',
      thumbnailUrl: '/demo-assets/cover-course-ts.svg',
      isFree: true,
      price: 0,
      instructorId: innovationsId,
      instructorName: 'AUREN Innovations',
      organization: 'AUREN Academy',
      enrollmentCount: 240,
      rating: 4.9,
      reviewCount: 48,
      enrollPresenter: true,
      progressPercent: 50,
    },
    {
      title: 'Python for Backend & AI Engineers',
      description: 'Learn async Python, API design, and structured Gemini AI tool workflows with practical exercises.',
      category: 'AI & ML',
      level: 'beginner' as const,
      estimatedDuration: '6h 00m',
      thumbnailUrl: '/demo-assets/cover-course-python.svg',
      isFree: true,
      price: 0,
      instructorId: priyaId,
      instructorName: 'Priya Nair',
      organization: 'AUREN AI Guild',
      enrollmentCount: 195,
      rating: 4.8,
      reviewCount: 37,
      enrollPresenter: false,
      progressPercent: 0,
    },
    {
      title: 'Production Next.js 16 & MongoDB Atlas',
      description: 'End-to-end production architecture: App Router, Mongoose modeling, RBAC middleware, and deployment.',
      category: 'Web Engineering',
      level: 'intermediate' as const,
      estimatedDuration: '8h 15m',
      thumbnailUrl: '/demo-assets/cover-course-nextjs.svg',
      isFree: false,
      price: 1499,
      instructorId: rahulId,
      instructorName: 'Rahul Sharma',
      organization: 'CloudScale',
      enrollmentCount: 128,
      rating: 4.9,
      reviewCount: 29,
      enrollPresenter: false,
      progressPercent: 0,
    },
    {
      title: 'Applied Machine Learning & LLM Systems',
      description: 'Evaluate prompts, build retrieval pipelines, and ship reliable AI assistants in production.',
      category: 'AI & ML',
      level: 'advanced' as const,
      estimatedDuration: '10h 00m',
      thumbnailUrl: '/demo-assets/cover-course-ml.svg',
      isFree: false,
      price: 2499,
      instructorId: priyaId,
      instructorName: 'Priya Nair',
      organization: 'AUREN AI Guild',
      enrollmentCount: 86,
      rating: 4.8,
      reviewCount: 21,
      enrollPresenter: false,
      progressPercent: 0,
    },
  ];

  for (const c of courseSeeds) {
    const { enrollPresenter, progressPercent, ...courseFields } = c;
    const savedCourse = await CourseModel.findOneAndUpdate(
      { title: c.title },
      {
        $set: {
          ...courseFields,
          language: 'English',
          status: 'published',
          moduleCount: 2,
          lessonCount: 4,
          objectives: ['Build production-ready patterns', 'Complete hands-on capstone exercises'],
          prerequisites: ['Basic programming fundamentals'],
          tags: [c.category.toLowerCase()],
          isFeatured: true,
          isDemo: true,
        },
      },
      { upsert: true, new: true }
    );

    const mod1 = await CourseModuleModel.findOneAndUpdate(
      { courseId: savedCourse._id, order: 1 },
      {
        $set: {
          courseId: savedCourse._id,
          title: 'Foundations & Architecture',
          order: 1,
          createdBy: c.instructorId,
        },
      },
      { upsert: true, new: true }
    );
    await CourseLessonModel.findOneAndUpdate(
      { moduleId: mod1._id, order: 1 },
      {
        $set: {
          courseId: savedCourse._id,
          moduleId: mod1._id,
          title: 'Core Concepts & Project Structure',
          content: 'Overview of clean separation between UI, API controllers, services, and database models.',
          durationMinutes: 25,
          isPreview: true,
          order: 1,
          createdBy: c.instructorId,
        },
      },
      { upsert: true }
    );

    if (enrollPresenter) {
      await CourseEnrollmentModel.findOneAndUpdate(
        { courseId: savedCourse._id, userId: presenterId },
        {
          $set: {
            courseId: savedCourse._id,
            userId: presenterId,
            paymentStatus: 'free',
            amountPaid: 0,
            progressPercent,
          },
        },
        { upsert: true }
      );
    }
  }

  // 2 Workspaces + Projects + Stages + Tasks + Announcements + Meetings
  const ws1 = await WorkspaceModel.findOneAndUpdate(
    { identifier: 'auren-capstone' },
    {
      $set: {
        name: 'AUREN Capstone Collaboration',
        identifier: 'auren-capstone',
        description: 'Active final-year CSE project workspace coordinating frontend, backend APIs, AI assistant, and live demo prep.',
        category: 'project',
        purpose: 'internal-team',
        visibility: 'public',
        logoUrl: '/demo-assets/avatar-presenter.svg',
        ownerId: presenterId,
        status: 'active',
        isDemo: true,
      },
    },
    { upsert: true, new: true }
  );

  const ws2 = await WorkspaceModel.findOneAndUpdate(
    { identifier: 'edtech-open-platform' },
    {
      $set: {
        name: 'Open-Source EdTech Platform',
        identifier: 'edtech-open-platform',
        description: 'Completed Phase 1 milestone workspace for open-source student mentorship and interactive labs.',
        category: 'learning',
        purpose: 'learning-group',
        visibility: 'public',
        logoUrl: '/demo-assets/avatar-rahul.svg',
        ownerId: rahulId,
        status: 'active',
        isDemo: true,
      },
    },
    { upsert: true, new: true }
  );

  const memberships: Array<{ workspaceId: Types.ObjectId; userId: Types.ObjectId; role: 'owner' | 'admin' | 'project_manager' | 'member' }> = [
    { workspaceId: ws1._id, userId: presenterId, role: 'owner' },
    { workspaceId: ws1._id, userId: rahulId, role: 'admin' },
    { workspaceId: ws1._id, userId: priyaId, role: 'project_manager' },
    { workspaceId: ws1._id, userId: arjunId, role: 'member' },
    { workspaceId: ws2._id, userId: rahulId, role: 'owner' },
    { workspaceId: ws2._id, userId: presenterId, role: 'member' },
    { workspaceId: ws2._id, userId: ananyaId, role: 'project_manager' },
  ];
  for (const m of memberships) {
    await WorkspaceMembershipModel.findOneAndUpdate(
      { workspaceId: m.workspaceId, userId: m.userId },
      { $set: { ...m, joinedAt: new Date() } },
      { upsert: true }
    );
  }

  const proj1 = await ProjectModel.findOneAndUpdate(
    { workspaceId: ws1._id, title: 'AUREN Full-Stack Platform Release' },
    {
      $set: {
        workspaceId: ws1._id,
        title: 'AUREN Full-Stack Platform Release',
        description: 'Deliver MongoDB Atlas persistence, auth OTP/reset/Google OAuth, LiveKit video, and Gemini AI.',
        category: 'engineering',
        status: 'in_progress',
        priority: 'high',
        managerId: presenterId,
        memberIds: [presenterId, rahulId, priyaId, arjunId],
        createdBy: presenterId,
        progress: 75,
        isDemo: true,
      },
    },
    { upsert: true, new: true }
  );

  await ProjectStageModel.findOneAndUpdate(
    { projectId: proj1._id, title: 'Backend & Auth Security' },
    {
      $set: {
        workspaceId: ws1._id,
        projectId: proj1._id,
        title: 'Backend & Auth Security',
        order: 1,
        status: 'completed',
      },
    },
    { upsert: true, new: true }
  );
  await ProjectStageModel.findOneAndUpdate(
    { projectId: proj1._id, title: 'Academic Presentation Polish' },
    {
      $set: {
        workspaceId: ws1._id,
        projectId: proj1._id,
        title: 'Academic Presentation Polish',
        order: 2,
        status: 'in_progress',
      },
    },
    { upsert: true, new: true }
  );

  await TaskModel.findOneAndUpdate(
    { projectId: proj1._id, title: 'Verify OTP, Password Reset & Google OAuth routes' },
    {
      $set: {
        workspaceId: ws1._id,
        projectId: proj1._id,
        title: 'Verify OTP, Password Reset & Google OAuth routes',
        description: 'Test email/mobile OTP and password reset flow end-to-end.',
        status: 'completed',
        priority: 'high',
        assigneeId: presenterId,
        createdBy: presenterId,
      },
    },
    { upsert: true }
  );
  await TaskModel.findOneAndUpdate(
    { projectId: proj1._id, title: 'Prepare live presentation walkthrough & demo dataset' },
    {
      $set: {
        workspaceId: ws1._id,
        projectId: proj1._id,
        title: 'Prepare live presentation walkthrough & demo dataset',
        description: 'Ensure all ★ DEMO records, LiveKit room, and Gemini AI responses are ready.',
        status: 'in_progress',
        priority: 'urgent',
        assigneeId: rahulId,
        createdBy: presenterId,
        deadline: new Date(now + 2 * 24 * 3600 * 1000),
      },
    },
    { upsert: true }
  );

  await AnnouncementModel.findOneAndUpdate(
    { workspaceId: ws1._id, title: 'Final-Year CSE Presentation Rehearsal' },
    {
      $set: {
        workspaceId: ws1._id,
        authorId: presenterId,
        title: 'Final-Year CSE Presentation Rehearsal',
        body: 'All modules (Work Dashboard, Learn, Skills Swap, Social Feed, DM, and Gemini AI) are seeded and ready for dry-run.',
        pinned: true,
        isDemo: true,
      },
    },
    { upsert: true }
  );

  await MeetingModel.findOneAndUpdate(
    { workspaceId: ws1._id, title: 'Demo Dry-Run & Q&A Prep' },
    {
      $set: {
        workspaceId: ws1._id,
        projectId: proj1._id,
        title: 'Demo Dry-Run & Q&A Prep',
        startsAt: new Date(now + 24 * 3600 * 1000),
        durationMinutes: 45,
        meetingUrl: '/learn',
        notes: 'Walk through workspace tasks, skill swaps, and live webinar room.',
        createdBy: presenterId,
        attendeeIds: [presenterId, rahulId, priyaId, arjunId],
        status: 'scheduled',
      },
    },
    { upsert: true }
  );

  // Notifications
  await NotificationModel.findOneAndUpdate(
    { userId: presenterId, title: 'Demo Environment Ready' },
    {
      $set: {
        userId: presenterId,
        type: 'workspace_announcement',
        title: 'Demo Environment Ready',
        body: 'AUREN Capstone Collaboration workspace and presentation dataset are ready.',
        href: '/work',
        isDemo: true,
      },
    },
    { upsert: true }
  );

  // Sample AI Conversation
  const aiConv = await AIConversationModel.findOneAndUpdate(
    { userId: presenterId, title: 'AUREN Presentation Guide' },
    {
      $set: {
        userId: presenterId,
        title: 'AUREN Presentation Guide',
        section: 'home',
        isDemo: true,
      },
    },
    { upsert: true, new: true }
  );
  await AIMessageModel.findOneAndUpdate(
    { conversationId: aiConv._id, role: 'user' },
    {
      $set: {
        conversationId: aiConv._id,
        userId: presenterId,
        role: 'user',
        content: 'Summarize the key full-stack modules in AUREN for my final-year presentation.',
      },
    },
    { upsert: true }
  );
  await AIMessageModel.findOneAndUpdate(
    { conversationId: aiConv._id, role: 'assistant' },
    {
      $set: {
        conversationId: aiConv._id,
        userId: presenterId,
        role: 'assistant',
        model: 'gemini-2.5-flash',
        content:
          'AUREN integrates five MongoDB-backed modules: (1) Auth & Security (Password, Email/Mobile OTP, Reset Link, Google OAuth), (2) Social Feed & Mutual-Connection Direct Messaging, (3) 1-on-1 Skill Exchange with LiveKit Video Sessions, (4) Learning Hub (Webinars, Workshops & Courses), and (5) Collaborative Workspaces with RBAC and Tasks.',
      },
    },
    { upsert: true }
  );

  console.log('SEED_DEMO_COMPLETE:');
  console.log(`  Presenter: ${PRESENTER_EMAIL} (★ DEMO)`);
  console.log(`  Accounts: ${ACCOUNTS.length}, Posts: ${postSeeds.length}, Events: ${eventSeeds.length}, Courses: ${courseSeeds.length}, Workspaces: 2`);
  await disconnectFromDatabase();
}

upsertDemoData().catch(async (err) => {
  console.error(err);
  await disconnectFromDatabase().catch(() => {});
  process.exit(1);
});

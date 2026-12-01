import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import type { Types } from 'mongoose';
import { connectToDatabase, disconnectFromDatabase } from '../src/server/db/connection';
import ActivityLogModel from '../src/server/models/ActivityLog';
import AnnouncementModel from '../src/server/models/Announcement';
import CommentModel from '../src/server/models/Comment';
import DecisionPollModel from '../src/server/models/DecisionPoll';
import DiscussionModel from '../src/server/models/Discussion';
import MeetingModel from '../src/server/models/Meeting';
import ProjectModel from '../src/server/models/Project';
import ProjectStageModel from '../src/server/models/ProjectStage';
import TaskDependencyModel from '../src/server/models/TaskDependency';
import TaskModel from '../src/server/models/Task';
import UserModel from '../src/server/models/User';
import WorkspaceInvitationModel from '../src/server/models/WorkspaceInvitation';
import WorkspaceJoinRequestModel from '../src/server/models/WorkspaceJoinRequest';
import WorkspaceMembershipModel from '../src/server/models/WorkspaceMembership';
import WorkspaceModel from '../src/server/models/Workspace';

function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, '');
    }
  }
}

loadEnv();

const demoPassword = process.env.DEMO_PASSWORD || 'Demo@12345';

interface SeedUser {
  name: string;
  email: string;
  headline: string;
  city: string;
  role: 'personal' | 'educator' | 'company_admin' | 'advertiser';
  isVerified?: boolean;
  swapCredits?: number;
  profileStrength?: number;
}

const users: SeedUser[] = [
  {
    name: 'Arjun Sharma', email: 'arjun@demo.hunar.in',
    headline: 'CS Student at IIT Delhi | Learning React & ML', city: 'New Delhi',
    role: 'personal', swapCredits: 3, profileStrength: 72,
  },
  {
    name: 'Priya Nair', email: 'priya@demo.hunar.in',
    headline: 'Full-Stack Engineer & Educator', city: 'Bangalore',
    role: 'educator', isVerified: true, swapCredits: 12, profileStrength: 94,
  },
  {
    name: 'Rahul Mehta', email: 'rahul@agritech.demo.hunar.in',
    headline: 'Product Lead @ AgriTech Innovations', city: 'Pune',
    role: 'company_admin', isVerified: true, profileStrength: 88,
  },
  {
    name: 'Sunita Kapoor', email: 'sunita@edutech.demo.hunar.in',
    headline: 'Marketing Head @ EduTech Solutions', city: 'Mumbai',
    role: 'advertiser', isVerified: true, profileStrength: 90,
  },
  {
    name: 'Neha Verma', email: 'neha@demo.hunar.in',
    headline: 'Product Designer', city: 'Hyderabad', role: 'personal', profileStrength: 68,
  },
  {
    name: 'Kabir Rao', email: 'kabir@demo.hunar.in',
    headline: 'Backend Engineer', city: 'Chennai', role: 'personal', profileStrength: 76,
  },
];

async function upsertUser(data: SeedUser) {
  const passwordHash = await bcrypt.hash(demoPassword, 10);
  return UserModel.findOneAndUpdate(
    { email: data.email },
    {
      $set: {
        name: data.name,
        headline: data.headline,
        city: data.city,
        role: data.role,
        isVerified: data.isVerified ?? false,
        swapCredits: data.swapCredits ?? 0,
        profileStrength: data.profileStrength ?? 50,
        onboardingComplete: true,
        intent: data.role === 'personal' ? 'learn' : data.role === 'educator' ? 'teach' : 'work',
        passwordHash,
      },
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  );
}

async function addMembership(workspaceId: Types.ObjectId, userId: Types.ObjectId, role: string) {
  await WorkspaceMembershipModel.updateOne(
    { workspaceId, userId },
    { $set: { role, status: 'active', joinedAt: new Date() } },
    { upsert: true },
  );
}

async function main() {
  await connectToDatabase();
  const created = new Map<string, Awaited<ReturnType<typeof upsertUser>>>();
  for (const data of users) created.set(data.email, await upsertUser(data));

  const arjun = created.get('arjun@demo.hunar.in')!;
  const priya = created.get('priya@demo.hunar.in')!;
  const rahul = created.get('rahul@agritech.demo.hunar.in')!;
  const sunita = created.get('sunita@edutech.demo.hunar.in')!;
  const neha = created.get('neha@demo.hunar.in')!;
  const kabir = created.get('kabir@demo.hunar.in')!;

  let workspace = await WorkspaceModel.findOne({ identifier: 'AUR-1001' });
  if (!workspace) {
    workspace = await WorkspaceModel.create({
      identifier: 'AUR-1001',
      name: 'AUREN Launch Sprint',
      description: 'Plan, build and launch the AUREN workspace experience with a cross-functional team.',
      category: 'project',
      purpose: 'internal-team',
      visibility: 'private',
      status: 'active',
      ownerId: arjun._id,
      createdBy: arjun._id,
      memberCount: 5,
      projectCount: 1,
    });
    await Promise.all([
      addMembership(workspace._id, arjun._id, 'owner'),
      addMembership(workspace._id, priya._id, 'admin'),
      addMembership(workspace._id, rahul._id, 'project_manager'),
      addMembership(workspace._id, neha._id, 'member'),
      addMembership(workspace._id, kabir._id, 'viewer'),
    ]);
    await ActivityLogModel.create([
      { workspaceId: workspace._id, actorId: arjun._id, action: 'created the workspace', targetType: 'workspace', targetId: workspace._id },
      { workspaceId: workspace._id, actorId: priya._id, action: 'joined the workspace', targetType: 'workspace', targetId: workspace._id },
    ]);
  }

  let community = await WorkspaceModel.findOne({ identifier: 'AUR-1002' });
  if (!community) {
    community = await WorkspaceModel.create({
      identifier: 'AUR-1002',
      name: 'Community Skill Exchange',
      description: 'Open community workspace for skill-swap sessions and learning circles.',
      category: 'community',
      purpose: 'community',
      visibility: 'public',
      status: 'active',
      ownerId: priya._id,
      createdBy: priya._id,
      memberCount: 3,
      projectCount: 0,
    });
    await Promise.all([
      addMembership(community._id, priya._id, 'owner'),
      addMembership(community._id, sunita._id, 'admin'),
      addMembership(community._id, arjun._id, 'member'),
    ]);
  }

  let project = await ProjectModel.findOne({ workspaceId: workspace._id, title: 'AUREN Mobile App' });
  if (!project) {
    project = await ProjectModel.create({
      workspaceId: workspace._id,
      title: 'AUREN Mobile App',
      description: 'Design and ship the first public release of the AUREN mobile experience.',
      category: 'product',
      startDate: new Date('2026-11-15T00:00:00.000Z'),
      deadline: new Date('2026-12-20T00:00:00.000Z'),
      priority: 'high',
      status: 'in_progress',
      managerId: rahul._id,
      memberIds: [arjun._id, priya._id, neha._id, kabir._id],
      progress: 25,
      createdBy: arjun._id,
    });
    await ProjectStageModel.create([
      { workspaceId: workspace._id, projectId: project._id, title: 'Research', description: 'User interviews and competitor review', order: 0, status: 'completed', completedAt: new Date('2026-11-28T00:00:00.000Z'), assigneeId: priya._id },
      { workspaceId: workspace._id, projectId: project._id, title: 'Design', description: 'Wireframes and high-fidelity screens', order: 1, status: 'in_progress', deadline: new Date('2026-12-10T00:00:00.000Z'), assigneeId: neha._id },
      { workspaceId: workspace._id, projectId: project._id, title: 'Build', description: 'API and frontend implementation', order: 2, status: 'pending', deadline: new Date('2026-12-18T00:00:00.000Z'), assigneeId: kabir._id },
      { workspaceId: workspace._id, projectId: project._id, title: 'Launch', description: 'QA, rollout and feedback', order: 3, status: 'pending', deadline: new Date('2026-12-22T00:00:00.000Z'), assigneeId: rahul._id },
    ]);
    const discovery = await TaskModel.create({ workspaceId: workspace._id, projectId: project._id, title: 'Interview 5 target users', description: 'Capture needs and pain points for the work dashboard.', status: 'completed', priority: 'medium', assigneeId: priya._id, tags: ['research'], createdBy: arjun._id, completedAt: new Date('2026-11-29T00:00:00.000Z'), order: 0 });
    const designs = await TaskModel.create({ workspaceId: workspace._id, projectId: project._id, title: 'Finish dashboard wireframes', description: 'Complete the workspace overview and task board layouts.', status: 'in_progress', priority: 'high', assigneeId: neha._id, deadline: new Date('2026-12-08T00:00:00.000Z'), tags: ['design'], createdBy: arjun._id, order: 1 });
    const api = await TaskModel.create({ workspaceId: workspace._id, projectId: project._id, title: 'Implement workspace APIs', description: 'Build CRUD, membership and invitation endpoints.', status: 'in_progress', priority: 'urgent', assigneeId: kabir._id, deadline: new Date('2026-12-12T00:00:00.000Z'), tags: ['backend'], createdBy: arjun._id, order: 2 });
    const qa = await TaskModel.create({ workspaceId: workspace._id, projectId: project._id, title: 'Run launch QA checklist', description: 'Verify flows on desktop and mobile.', status: 'todo', priority: 'high', assigneeId: arjun._id, deadline: new Date('2026-12-17T00:00:00.000Z'), tags: ['qa'], createdBy: arjun._id, order: 3 });
    await TaskDependencyModel.create([
      { workspaceId: workspace._id, taskId: designs._id, dependsOnTaskId: discovery._id },
      { workspaceId: workspace._id, taskId: api._id, dependsOnTaskId: designs._id },
      { workspaceId: workspace._id, taskId: qa._id, dependsOnTaskId: api._id },
    ]);

    await DiscussionModel.create({ workspaceId: workspace._id, projectId: project._id, channel: 'general', title: 'Launch planning', createdBy: arjun._id });
    const discussion = await DiscussionModel.findOne({ workspaceId: workspace._id, title: 'Launch planning' });
    await CommentModel.create({ workspaceId: workspace._id, targetType: 'discussion', targetId: discussion!._id, authorId: priya._id, body: 'Research is complete. Moving into design next.', mentions: [arjun._id] });
    await AnnouncementModel.create({ workspaceId: workspace._id, projectId: project._id, title: 'Kickoff: AUREN Launch Sprint', body: 'This workspace is the single source of truth for the launch. Please keep tasks and decisions updated here.', authorId: arjun._id, pinned: true });
    await DecisionPollModel.create({ workspaceId: workspace._id, projectId: project._id, question: 'Which launch date should we target?', options: [{ id: 'dec-12', label: '12 December', voterIds: [arjun._id] }, { id: 'dec-20', label: '20 December', voterIds: [priya._id, rahul._id] }], status: 'open', closesAt: new Date('2026-12-15T00:00:00.000Z'), createdBy: arjun._id });
    await MeetingModel.create({ workspaceId: workspace._id, projectId: project._id, title: 'Weekly launch sync', startsAt: new Date('2026-12-03T10:30:00.000Z'), durationMinutes: 30, meetingUrl: 'https://meet.google.com/', createdBy: rahul._id, attendeeIds: [arjun._id, priya._id, neha._id], status: 'scheduled' });
    await WorkspaceInvitationModel.create({ workspaceId: workspace._id, email: 'new.member@example.com', role: 'member', tokenHash: 'seed-placeholder-token', status: 'pending', expiresAt: new Date(Date.now() + 7 * 86400000), invitedBy: arjun._id });
    await WorkspaceJoinRequestModel.create({ workspaceId: community._id, userId: kabir._id, message: 'I would like to join the learning circle.', status: 'pending' });
  }

  console.log('Seed complete. Demo password:', demoPassword);
  console.log('Demo accounts:', users.slice(0, 4).map((u) => u.email).join(', '));
  await disconnectFromDatabase();
}

main().catch(async (error) => {
  console.error(error);
  await disconnectFromDatabase();
  process.exit(1);
});

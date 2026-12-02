import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';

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

async function main() {
  loadEnv();
  const nodeEnv = process.env.NODE_ENV || 'development';
  const demoMode = process.env.DEMO_MODE === 'true';
  const uri = process.env.MONGODB_URI || '';

  if (!uri) {
    console.error('ABORT: MONGODB_URI is not configured.');
    process.exit(1);
  }
  if (nodeEnv === 'production') {
    console.error('ABORT: Refusing to run demo reset when NODE_ENV=production.');
    process.exit(1);
  }
  if (!demoMode) {
    console.error('ABORT: Set DEMO_MODE=true in .env.local to confirm this is a demo/development environment.');
    process.exit(1);
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection.db!;
  const dbName = db.databaseName;

  if (/prod/i.test(dbName)) {
    console.error(`ABORT: Database name "${dbName}" looks like a production database.`);
    await mongoose.disconnect();
    process.exit(1);
  }

  console.log(`Safe demo target verified: db="${dbName}", NODE_ENV="${nodeEnv}", DEMO_MODE=true`);

  // Find demo users (explicitly marked isDemo or known demo email domains)
  const demoUsers = await db
    .collection('users')
    .find({
      $or: [
        { isDemo: true },
        { email: /@demo\.hunar\.in$/i },
        { email: /@auren\.demo$/i },
        { email: /^demo/i },
      ],
    })
    .project({ _id: 1, email: 1 })
    .toArray();

  const demoUserIds = demoUsers.map((u) => u._id);
  console.log(`Found ${demoUserIds.length} demo/sample user accounts to clean.`);

  // Delete demo-marked or demo-owned records across collections
  const byUserOrDemo = (userField: string) => ({
    $or: [{ isDemo: true }, ...(demoUserIds.length ? [{ [userField]: { $in: demoUserIds } }] : [])],
  });

  const deletions: Array<[string, Record<string, unknown>]> = [
    ['sessions', demoUserIds.length ? { userId: { $in: demoUserIds } } : { _id: null }],
    ['authtokens', demoUserIds.length ? { userId: { $in: demoUserIds } } : { _id: null }],
    ['userprofiles', byUserOrDemo('userId')],
    ['userfollows', demoUserIds.length ? { $or: [{ followerId: { $in: demoUserIds } }, { followingId: { $in: demoUserIds } }] } : { _id: null }],
    ['connections', demoUserIds.length ? { $or: [{ requesterId: { $in: demoUserIds } }, { recipientId: { $in: demoUserIds } }] } : { _id: null }],
    ['directmessages', byUserOrDemo('senderId')],
    ['posts', byUserOrDemo('authorId')],
    ['postlikes', demoUserIds.length ? { userId: { $in: demoUserIds } } : { _id: null }],
    ['postsaves', demoUserIds.length ? { userId: { $in: demoUserIds } } : { _id: null }],
    ['postcomments', demoUserIds.length ? { authorId: { $in: demoUserIds } } : { _id: null }],
    ['postreports', demoUserIds.length ? { reporterId: { $in: demoUserIds } } : { _id: null }],
    ['skillexchangerequests', demoUserIds.length ? { $or: [{ isDemo: true }, { senderId: { $in: demoUserIds } }, { receiverId: { $in: demoUserIds } }] } : { isDemo: true }],
    ['skillswaps', demoUserIds.length ? { $or: [{ isDemo: true }, { participantIds: { $in: demoUserIds } }] } : { isDemo: true }],
    ['swapsessions', demoUserIds.length ? { proposerId: { $in: demoUserIds } } : { _id: null }],
    ['learningevents', byUserOrDemo('organizer.userId')],
    ['eventregistrations', demoUserIds.length ? { userId: { $in: demoUserIds } } : { _id: null }],
    ['eventinteractions', demoUserIds.length ? { userId: { $in: demoUserIds } } : { _id: null }],
    ['eventposts', demoUserIds.length ? { authorId: { $in: demoUserIds } } : { _id: null }],
    ['courses', byUserOrDemo('instructorId')],
    ['coursemodules', demoUserIds.length ? { createdBy: { $in: demoUserIds } } : { _id: null }],
    ['courselessons', demoUserIds.length ? { createdBy: { $in: demoUserIds } } : { _id: null }],
    ['courseenrollments', demoUserIds.length ? { userId: { $in: demoUserIds } } : { _id: null }],
    ['coursereviews', demoUserIds.length ? { userId: { $in: demoUserIds } } : { _id: null }],
    ['workspaces', byUserOrDemo('ownerId')],
    ['workspacememberships', demoUserIds.length ? { userId: { $in: demoUserIds } } : { _id: null }],
    ['workspaceinvitations', demoUserIds.length ? { inviterId: { $in: demoUserIds } } : { _id: null }],
    ['workspacejoinrequests', demoUserIds.length ? { userId: { $in: demoUserIds } } : { _id: null }],
    ['projects', byUserOrDemo('createdBy')],
    ['projectstages', demoUserIds.length ? { createdBy: { $in: demoUserIds } } : { _id: null }],
    ['tasks', demoUserIds.length ? { createdBy: { $in: demoUserIds } } : { _id: null }],
    ['taskdependencies', { _id: { $exists: true } }],
    ['announcements', byUserOrDemo('authorId')],
    ['discussions', demoUserIds.length ? { authorId: { $in: demoUserIds } } : { _id: null }],
    ['comments', demoUserIds.length ? { authorId: { $in: demoUserIds } } : { _id: null }],
    ['decisionpolls', demoUserIds.length ? { createdBy: { $in: demoUserIds } } : { _id: null }],
    ['meetings', demoUserIds.length ? { createdBy: { $in: demoUserIds } } : { _id: null }],
    ['notifications', byUserOrDemo('userId')],
    ['activitylogs', demoUserIds.length ? { actorId: { $in: demoUserIds } } : { _id: null }],
    ['aiconversations', byUserOrDemo('userId')],
    ['aimessages', demoUserIds.length ? { userId: { $in: demoUserIds } } : { _id: null }],
    ['users', demoUserIds.length ? { _id: { $in: demoUserIds } } : { _id: null }],
  ];

  let totalDeleted = 0;
  for (const [colName, filter] of deletions) {
    const exists = await db.listCollections({ name: colName }).hasNext();
    if (!exists) continue;
    const res = await db.collection(colName).deleteMany(filter);
    if (res.deletedCount > 0) {
      console.log(`  cleaned ${colName}: -${res.deletedCount}`);
      totalDeleted += res.deletedCount;
    }
  }

  console.log(`RESET_COMPLETE: removed ${totalDeleted} demo/sample records; non-demo records preserved.`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

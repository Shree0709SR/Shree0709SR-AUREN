import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';

function loadEnv() {
  for (const name of ['.env.local', '.env']) {
    const envPath = path.resolve(process.cwd(), name);
    if (!fs.existsSync(envPath)) continue;
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && process.env[m[1]] === undefined) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
      }
    }
  }
}

async function main() {
  loadEnv();
  const uri = process.env.MONGODB_URI || '';
  if (!uri) {
    throw new Error('MONGODB_URI is not configured in .env.local');
  }
  const safeUriInfo = uri.replace(/:\/\/([^:]+):([^@]+)@/, '://<user>:<hidden>@');
  console.log('URI_PATTERN:', safeUriInfo);
  console.log('NODE_ENV:', process.env.NODE_ENV || 'development');
  console.log('DEMO_MODE:', process.env.DEMO_MODE || 'not set');

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection.db!;
  console.log('DB_NAME:', db.databaseName);

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.resolve(process.cwd(), 'backups', `backup-${stamp}`);
  fs.mkdirSync(backupDir, { recursive: true });

  const cols = await db.listCollections().toArray();
  let totalDocs = 0;
  for (const c of cols.sort((a, b) => a.name.localeCompare(b.name))) {
    const docs = await db.collection(c.name).find({}).toArray();
    totalDocs += docs.length;
    console.log(`  ${c.name}: ${docs.length}`);
    fs.writeFileSync(
      path.join(backupDir, `${c.name}.json`),
      JSON.stringify(docs, null, 2),
      'utf8',
    );
  }
  console.log(`BACKUP_DIR: ${backupDir}`);
  console.log(`TOTAL_DOCS_BACKED_UP: ${totalDocs}`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});

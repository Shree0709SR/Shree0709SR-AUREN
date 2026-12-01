import mongoose from 'mongoose';

interface CachedConnection {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  uri: string | null;
}

// Cache the connection across hot reloads and across route handlers in one process.
const globalForMongoose = globalThis as typeof globalThis & {
  __hunarMongoose?: CachedConnection;
};

const cache: CachedConnection = globalForMongoose.__hunarMongoose ?? {
  conn: null,
  promise: null,
  uri: null,
};
globalForMongoose.__hunarMongoose = cache;

export async function connectToDatabase(uriOverride?: string): Promise<typeof mongoose> {
  const uri = uriOverride ?? process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not configured. Copy .env.example to .env.local and set it.');
  }

  if (cache.conn && cache.uri === uri && cache.conn.connection.readyState === 1) {
    return cache.conn;
  }

  // A different URI (tests) requires a fresh connection.
  if (cache.uri !== uri && cache.conn) {
    await mongoose.disconnect();
    cache.conn = null;
    cache.promise = null;
  }

  if (!cache.promise) {
    cache.promise = mongoose.connect(uri, {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
    });
    cache.uri = uri;
  }

  try {
    cache.conn = await cache.promise;
  } catch (error) {
    cache.promise = null;
    cache.conn = null;
    cache.uri = null;
    throw error;
  }

  return cache.conn;
}

export async function disconnectFromDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  cache.conn = null;
  cache.promise = null;
  cache.uri = null;
}

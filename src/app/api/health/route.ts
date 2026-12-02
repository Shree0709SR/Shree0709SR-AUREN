import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/server/db/connection';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await connectToDatabase();
    return NextResponse.json({ success: true, data: { status: 'ok', database: 'connected' } });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'DB_UNAVAILABLE',
          message: err instanceof Error ? err.message : 'Database connection failed.',
        },
      },
      { status: 503 }
    );
  }
}

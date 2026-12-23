import { createHash } from 'node:crypto';
import { createClient } from '@libsql/client';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  let client: ReturnType<typeof createClient> | undefined;
  try {
    const url = new URL((process.env.TURSO_DATABASE_URL || '').trim());
    const authToken = process.env.TURSO_AUTH_TOKEN;
    if (
      !['libsql:', 'https:', 'wss:'].includes(url.protocol) ||
      !authToken ||
      url.username ||
      url.password
    )
      throw new Error('PERSISTENT_STORAGE_UNAVAILABLE');
    client = createClient({ url: url.href, authToken });
    await client.execute('SELECT 1');
    // Opaque, non-authenticating namespace allows comparing deployments without
    // exposing database URLs, tokens, customer records or configuration values.
    const databaseScope = createHash('sha256')
      .update(url.hostname.toLowerCase() + url.pathname.replace(/\/$/, ''))
      .digest('hex');
    return NextResponse.json({ ok: true, storage: 'persistent', databaseScope }, { headers });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503, headers });
  } finally {
    client?.close();
  }
}

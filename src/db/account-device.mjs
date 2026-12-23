import crypto from 'node:crypto';

export const DEVICE_COOKIE = 'mn_device';
export const deviceTokenValid = (value) =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);
const digest = (value) => crypto.createHash('sha256').update(value).digest('hex');
const admin = (role) => ['ADMIN', 'SUPER_ADMIN'].includes(role);
const same = (a, b) =>
  typeof a === 'string' &&
  typeof b === 'string' &&
  a.length === b.length &&
  crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function issueDeviceSession(
  client,
  userId,
  deviceToken,
  token = crypto.randomBytes(32).toString('base64url'),
) {
  const tx = await client.transaction('write');
  try {
    const user = (
      await tx.execute({
        sql: 'SELECT u.id, u.deleted_at, r.code AS roleCode FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?',
        args: [userId],
      })
    ).rows[0];
    if (!user || user.deleted_at) return { error: { code: 'ACCOUNT_DISABLED', status: 403 } };
    const unlimited = admin(user.roleCode);
    const device = unlimited
      ? null
      : deviceTokenValid(deviceToken)
        ? deviceToken
        : crypto.randomBytes(32).toString('base64url');
    const deviceHash = device ? digest(device) : null;
    if (!unlimited) {
      await tx.execute({
        sql: 'INSERT INTO account_devices(user_id,device_hash) VALUES (?,?) ON CONFLICT(user_id) DO NOTHING',
        args: [userId, deviceHash],
      });
      const bound = (
        await tx.execute({
          sql: 'SELECT device_hash FROM account_devices WHERE user_id=?',
          args: [userId],
        })
      ).rows[0];
      if (!same(bound?.device_hash, deviceHash))
        return { error: { code: 'DEVICE_LOCKED', status: 403 } };
    }
    const expiresAt = new Date(Date.now() + 7 * 86400000);
    const id = crypto.randomUUID();
    await tx.execute({
      sql: "INSERT INTO sessions(id,user_id,token_hash,expires_at,created_at) VALUES (?,?,?,?,datetime('now'))",
      args: [id, userId, digest(token), expiresAt.toISOString()],
    });
    if (deviceHash)
      await tx.execute({
        sql: 'INSERT INTO session_devices(session_id,device_hash) VALUES (?,?)',
        args: [id, deviceHash],
      });
    await tx.commit();
    return { token, expiresAt, deviceToken: device };
  } finally {
    tx.close();
  }
}

export async function readDeviceSession(client, token, deviceToken) {
  if (!token || typeof token !== 'string') return null;
  const row = (
    await client.execute({
      sql: `SELECT s.id AS sessionId,u.id,u.email,u.username,r.code AS roleCode,u.role_id AS roleId,
          ad.device_hash AS boundHash,sd.device_hash AS sessionHash
          FROM sessions s JOIN users u ON u.id=s.user_id JOIN roles r ON r.id=u.role_id
          LEFT JOIN account_devices ad ON ad.user_id=u.id LEFT JOIN session_devices sd ON sd.session_id=s.id
          WHERE s.token_hash=? AND datetime(s.expires_at)>datetime('now') AND u.deleted_at IS NULL LIMIT 1`,
      args: [digest(token)],
    })
  ).rows[0];
  if (!row) return null;
  if (
    !admin(row.roleCode) &&
    (!deviceTokenValid(deviceToken) ||
      !same(row.boundHash, digest(deviceToken)) ||
      !same(row.sessionHash, row.boundHash))
  )
    return null;
  return {
    sessionId: row.sessionId,
    id: row.id,
    email: row.email,
    username: row.username,
    roleCode: row.roleCode,
    roleId: row.roleId,
  };
}

export async function resetAccountDevice(client, userId, reviewedBy) {
  await client.batch(
    [
      {
        sql: 'DELETE FROM session_devices WHERE session_id IN (SELECT id FROM sessions WHERE user_id=?)',
        args: [userId],
      },
      { sql: 'DELETE FROM sessions WHERE user_id=?', args: [userId] },
      { sql: 'DELETE FROM account_devices WHERE user_id=?', args: [userId] },
      {
        sql: "INSERT INTO security_logs(id,user_id,type,detail,ip,created_at) VALUES (?,?,'device-reset',?,NULL,datetime('now'))",
        args: [crypto.randomUUID(), userId, `Device reset by ${reviewedBy}`],
      },
    ],
    'write',
  );
  return { reset: true };
}

export function buildDeviceCookie(token) {
  if (!deviceTokenValid(token)) throw new Error('INVALID_DEVICE_TOKEN');
  return `${DEVICE_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000`;
}

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createClient } from '@libsql/client';
import {
  issueDeviceSession,
  readDeviceSession,
  resetAccountDevice,
  buildDeviceCookie,
} from '../src/db/account-device.mjs';

async function fixture(role = 'USER') {
  const db = createClient({ url: ':memory:' });
  await db.executeMultiple(readFileSync('data/db/schema.sql', 'utf8'));
  await db.execute({
    sql: 'INSERT INTO roles(id,code,name) VALUES (?,?,?)',
    args: ['role', role, role],
  });
  await db.execute({
    sql: 'INSERT INTO users(id,email,username,password_hash,role_id) VALUES (?,?,?,?,?)',
    args: ['user', 'learner@example.test', 'learner', 'not-a-login-secret', 'role'],
  });
  return db;
}
const firstDevice = 'a'.repeat(43),
  otherDevice = 'b'.repeat(43);

test('ordinary accounts retain one device across repeated sign-in and logout and reject another cookie', async () => {
  const db = await fixture();
  try {
    const first = await issueDeviceSession(db, 'user', firstDevice);
    const second = await issueDeviceSession(db, 'user', otherDevice);
    assert.equal(second.error.code, 'DEVICE_LOCKED');
    assert.equal((await readDeviceSession(db, first.token, firstDevice)).id, 'user');
    assert.equal(await readDeviceSession(db, first.token, otherDevice), null);
    assert.equal(await readDeviceSession(db, first.token, null), null);
    assert.ok((await issueDeviceSession(db, 'user', firstDevice)).token);
    const dump = JSON.stringify((await db.execute('SELECT * FROM account_devices')).rows);
    assert.equal(dump.includes(firstDevice), false);
    assert.match(buildDeviceCookie(firstDevice), /HttpOnly; Secure; SameSite=Lax/);
    assert.throws(() => buildDeviceCookie('bad'));
  } finally {
    db.close();
  }
});

test('a trusted admin reset revokes every old session before a new device can claim the account', async () => {
  const db = await fixture();
  try {
    const first = await issueDeviceSession(db, 'user', firstDevice);
    await resetAccountDevice(db, 'user', 'admin-fixture');
    assert.equal(await readDeviceSession(db, first.token, firstDevice), null);
    assert.ok((await issueDeviceSession(db, 'user', otherDevice)).token);
    assert.equal((await issueDeviceSession(db, 'user', firstDevice)).error.code, 'DEVICE_LOCKED');
  } finally {
    db.close();
  }
});

test('admin roles permit independent devices and legacy sessions; ordinary legacy and expired sessions fail closed', async () => {
  for (const role of ['USER', 'ADMIN', 'SUPER_ADMIN']) {
    const db = await fixture(role);
    try {
      const first = await issueDeviceSession(db, 'user', firstDevice);
      const other = await issueDeviceSession(db, 'user', otherDevice);
      if (role === 'USER') assert.equal(other.error.code, 'DEVICE_LOCKED');
      else {
        assert.ok(other.token);
        assert.ok(await readDeviceSession(db, first.token, null));
        assert.ok(await readDeviceSession(db, other.token, null));
      }
      await db.execute('DELETE FROM session_devices');
      assert.equal(Boolean(await readDeviceSession(db, first.token, firstDevice)), role !== 'USER');
      await db.execute("UPDATE sessions SET expires_at=datetime('now','-1 hour')");
      assert.equal(await readDeviceSession(db, first.token, firstDevice), null);
    } finally {
      db.close();
    }
  }
});

test('concurrent first device claims never issue sessions for two different devices', async () => {
  const db = await fixture();
  try {
    const results = await Promise.allSettled([
      issueDeviceSession(db, 'user', firstDevice),
      issueDeviceSession(db, 'user', otherDevice),
    ]);
    const issued = results.filter((x) => x.status === 'fulfilled' && x.value.token);
    assert.equal(issued.length, 1);
    assert.equal(
      (await db.execute('SELECT COUNT(*) AS count FROM account_devices')).rows[0].count,
      1,
    );
  } finally {
    db.close();
  }
});

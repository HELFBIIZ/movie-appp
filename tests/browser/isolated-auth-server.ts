import { spawn, type ChildProcess } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, symlinkSync, unlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer } from 'node:net';

export async function isolatedAuthServer() {
  const root = process.cwd();
  const temporary = mkdtempSync(path.join(tmpdir(), 'vxnta-device-http-'));
  if (!path.resolve(temporary).startsWith(path.resolve(tmpdir()) + path.sep + 'vxnta-device-http-'))
    throw new Error('Unexpected fixture directory');
  mkdirSync(path.join(temporary, 'data/db'), { recursive: true });
  for (const file of ['schema.sql', 'seeds.sql'])
    copyFileSync(path.join(root, 'data/db', file), path.join(temporary, 'data/db', file));
  for (const name of ['.next', 'node_modules'])
    symlinkSync(
      path.join(root, name),
      path.join(temporary, name),
      process.platform === 'win32' ? 'junction' : 'dir',
    );
  const env = { ...process.env };
  for (const key of Object.keys(env))
    if (
      /TURSO|CLERK|WIRE_|QPAY_|OPENSUBTITLES|TRANSLATE|^NETLIFY$|^RENDER$|^DATABASE_URL$/.test(key)
    )
      delete env[key];
  const port = await new Promise<number>((resolve, reject) => {
    const socket = createServer();
    socket.once('error', reject);
    socket.listen(0, () => {
      const address = socket.address();
      if (!address || typeof address === 'string')
        return reject(new Error('Port allocation failed'));
      socket.close(() => resolve(address.port));
    });
  });
  const base = `http://localhost:${port}`;
  const server: ChildProcess = spawn(
    process.execPath,
    [
      path.join(root, 'node_modules/next/dist/bin/next'),
      'start',
      '--hostname',
      'localhost',
      '--port',
      String(port),
    ],
    { cwd: temporary, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  let logs = '';
  server.stdout?.on('data', (part) => {
    logs = (logs + part).slice(-6000);
  });
  server.stderr?.on('data', (part) => {
    logs = (logs + part).slice(-6000);
  });
  const stopped = new Promise<void>((resolve) => server.once('exit', () => resolve()));
  async function close() {
    if (server.exitCode === null) server.kill();
    await stopped;
    for (const name of ['.next', 'node_modules']) unlinkSync(path.join(temporary, name));
    rmSync(temporary, { recursive: true, force: true });
  }
  try {
    const deadline = Date.now() + 60000;
    while (Date.now() < deadline) {
      if (server.exitCode !== null) throw new Error(`Isolated auth server stopped: ${logs}`);
      try {
        await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(1000) });
        return { base, directory: temporary, close };
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
    }
    throw new Error(`Isolated auth server not ready: ${logs}`);
  } catch (error) {
    await close();
    throw error;
  }
}

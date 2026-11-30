#!/usr/bin/env node
/**
 * LICH30 máy smoke — API only (no deploy / no secrets / no deposit).
 * Expects backend on 127.0.0.1:PORT (default 3000).
 */
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 3000);
const BASE = `http://127.0.0.1:${PORT}`;
const FIXTURE = '0x1111111111111111111111111111111111111111';

const results = [];

function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  const mark = ok ? 'PASS' : 'FAIL';
  console.log(`${mark}  ${name}${detail ? ` — ${detail}` : ''}`);
}

async function jsonFetch(url, opts) {
  const res = await fetch(url, opts);
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { res, body };
}

async function runAgainstLive() {
  const health = await jsonFetch(`${BASE}/api/health`);
  record('GET /api/health', health.res.status === 200 && health.body?.ok === true, JSON.stringify(health.body?.data || {}));

  const meta = await jsonFetch(`${BASE}/api/meta`);
  record(
    'GET /api/meta',
    meta.res.status === 200 && meta.body?.data?.surface === 'sandbox-mxh',
    `commit=${meta.body?.data?.release?.commit ?? 'null'} mock=${meta.body?.data?.mock_chain}`,
  );

  const posts0 = await jsonFetch(`${BASE}/api/posts`);
  record('GET /api/posts', posts0.res.status === 200 && Array.isArray(posts0.body), `n=${Array.isArray(posts0.body) ? posts0.body.length : '?'}`);

  const badShare = await jsonFetch(`${BASE}/api/share`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ userAddress: 'not-an-address', content: 'x' }),
  });
  record('POST /api/share invalid address → 400', badShare.res.status === 400);

  const share = await jsonFetch(`${BASE}/api/share`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ userAddress: FIXTURE, content: 'LICH30 máy smoke share' }),
  });
  record(
    'POST /api/share mock',
    share.res.status === 201 && share.body?.ok === true && share.body?.data?.id,
    `id=${share.body?.data?.id}`,
  );

  const postId = share.body?.data?.id;
  const like = await jsonFetch(`${BASE}/api/like/${postId}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ userAddress: FIXTURE }),
  });
  record('POST /api/like/:id', like.res.status === 200 && like.body?.data?.likes >= 1, `likes=${like.body?.data?.likes}`);

  const points = await jsonFetch(`${BASE}/api/points/${FIXTURE}`);
  record('GET /api/points/:addr', points.res.status === 200 && points.body?.data?.points >= 11, `points=${points.body?.data?.points}`);

  const cors = await fetch(`${BASE}/api/health`, {
    method: 'OPTIONS',
    headers: { origin: 'https://evil.example', 'access-control-request-method': 'GET' },
  });
  record(
    'CORS evil Origin → no ACAO',
    cors.status === 204 && cors.headers.get('access-control-allow-origin') === null,
    `acao=${cors.headers.get('access-control-allow-origin')}`,
  );

  const corsOk = await fetch(`${BASE}/api/health`, {
    method: 'OPTIONS',
    headers: { origin: 'http://localhost:5173', 'access-control-request-method': 'GET' },
  });
  record(
    'CORS localhost:5173 → reflect',
    corsOk.headers.get('access-control-allow-origin') === 'http://localhost:5173',
  );
}

async function main() {
  const manageServer = process.env.SMOKE_EXTERNAL !== '1';
  let child;
  if (manageServer) {
    child = spawn(process.execPath, ['server.js'], {
      cwd: path.join(root, 'backend'),
      env: {
        ...process.env,
        PORT: String(PORT),
        MOCK_CHAIN: '1',
        GIT_SHA: process.env.GIT_SHA || 'smoke-local',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let booted = false;
    child.stdout.on('data', (buf) => {
      const line = buf.toString();
      if (line.includes('"event":"listen"')) booted = true;
    });
    child.stderr.on('data', (buf) => process.stderr.write(buf));
    for (let i = 0; i < 40 && !booted; i += 1) {
      await sleep(100);
      if (child.exitCode != null) break;
    }
    if (!booted) {
      console.error('FAIL  server did not boot');
      process.exit(1);
    }
  }

  try {
    await runAgainstLive();
  } finally {
    if (child && child.exitCode == null) {
      child.kill('SIGTERM');
    }
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\nLICH30 máy smoke: ${results.length - failed.length}/${results.length} PASS`);
  if (failed.length) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

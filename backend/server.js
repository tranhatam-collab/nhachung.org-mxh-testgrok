/**
 * Sandbox MXH API — local / máy only.
 * Default: MOCK_CHAIN=1 (no Infura, no private keys, no deposit).
 * Do not deploy as production Nhà Chung; see STATUS.md.
 */
const express = require('express');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 3000);
const MOCK_CHAIN = process.env.MOCK_CHAIN !== '0';
const GIT_SHA = (process.env.GIT_SHA || '').trim() || null;
const ALLOWED_ORIGINS = new Set(
  (process.env.CORS_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
);

const app = express();
app.use(express.json({ limit: '32kb' }));

/** In-memory store — sandbox only; wiped on process restart. */
let posts = [];
let nextId = 1;
const pointsByAddress = new Map();

function corsHeaders(req, res, next) {
  const origin = req.headers.origin || '';
  // Fail-closed: never reflect unknown Origins; never send *.
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type,authorization');
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  return next();
}

app.use(corsHeaders);

function isAddress(value) {
  return typeof value === 'string' && /^0x[a-fA-F0-9]{40}$/.test(value.trim());
}

function mockAddPoints(userAddress, amount) {
  const key = userAddress.toLowerCase();
  const next = (pointsByAddress.get(key) || 0) + amount;
  pointsByAddress.set(key, next);
  return { mode: 'mock', points: next, amount };
}

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    data: {
      app: 'nhachung-mxh-testgrok',
      status: 'healthy',
      mock_chain: MOCK_CHAIN,
      checked_at: Date.now(),
    },
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    data: {
      app: 'nhachung-mxh-testgrok',
      status: 'healthy',
      mock_chain: MOCK_CHAIN,
      checked_at: Date.now(),
    },
  });
});

app.get('/api/meta', (_req, res) => {
  res.json({
    ok: true,
    data: {
      app: 'nhachung-mxh-testgrok',
      surface: 'sandbox-mxh',
      release: { commit: GIT_SHA },
      mock_chain: MOCK_CHAIN,
      checked_at: Date.now(),
    },
  });
});

app.get('/api/posts', (_req, res) => {
  res.json(posts);
});

app.post('/api/posts', (req, res) => {
  const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
  if (!content) {
    return res.status(400).json({ ok: false, error: { code: 'missing_fields', message: 'content required' } });
  }
  const post = {
    id: nextId++,
    user: req.body.user || 'anonymous',
    content,
    likes: 0,
    points: 0,
    timestamp: Date.now(),
  };
  posts.push(post);
  return res.status(201).json({ ok: true, data: post });
});

app.post('/api/share', (req, res) => {
  const { userAddress, content } = req.body || {};
  if (!content || typeof content !== 'string' || !content.trim()) {
    return res.status(400).json({ ok: false, error: { code: 'missing_fields', message: 'content required' } });
  }
  if (!isAddress(userAddress)) {
    return res.status(400).json({
      ok: false,
      error: { code: 'invalid_address', message: 'userAddress must be 0x + 40 hex' },
    });
  }
  if (!MOCK_CHAIN) {
    // Fail closed: real chain path requires Founder secrets — never call Infura from sandbox.
    return res.status(503).json({
      ok: false,
      error: {
        code: 'chain_disabled',
        message: 'On-chain disabled. Set MOCK_CHAIN=1 for local máy, or Founder wires secrets out-of-band.',
      },
    });
  }

  const reward = mockAddPoints(userAddress, 10);
  const post = {
    id: nextId++,
    user: userAddress,
    content: content.trim(),
    likes: 0,
    points: reward.amount,
    chain: reward,
    timestamp: Date.now(),
  };
  posts.push(post);
  return res.status(201).json({ ok: true, data: post, message: 'Shared (mock on-chain)' });
});

app.post('/api/like/:postId', (req, res) => {
  const postId = Number(req.params.postId);
  const { userAddress } = req.body || {};
  if (!Number.isFinite(postId)) {
    return res.status(400).json({ ok: false, error: { code: 'invalid_id' } });
  }
  if (!isAddress(userAddress)) {
    return res.status(400).json({ ok: false, error: { code: 'invalid_address' } });
  }
  const post = posts.find((p) => p.id === postId);
  if (!post) {
    return res.status(404).json({ ok: false, error: { code: 'not_found' } });
  }
  post.likes = (post.likes || 0) + 1;
  if (MOCK_CHAIN) {
    const reward = mockAddPoints(userAddress, 1);
    post.points = (post.points || 0) + reward.amount;
  }
  return res.json({ ok: true, data: post });
});

app.get('/api/points/:address', (req, res) => {
  if (!isAddress(req.params.address)) {
    return res.status(400).json({ ok: false, error: { code: 'invalid_address' } });
  }
  const points = pointsByAddress.get(req.params.address.toLowerCase()) || 0;
  return res.json({ ok: true, data: { address: req.params.address, points, mode: MOCK_CHAIN ? 'mock' : 'disabled' } });
});

// Refuse accidental production-looking mounts of placeholder Infura routes.
app.use('/api', (_req, res) => {
  res.status(404).json({ ok: false, error: { code: 'not_found' } });
});

if (require.main === module) {
  app.listen(PORT, '127.0.0.1', () => {
    // eslint-disable-next-line no-console
    console.log(
      JSON.stringify({
        event: 'listen',
        host: '127.0.0.1',
        port: PORT,
        mock_chain: MOCK_CHAIN,
        release_commit: GIT_SHA,
        pid: process.pid,
        nonce: crypto.randomBytes(4).toString('hex'),
      }),
    );
  });
}

module.exports = { app, MOCK_CHAIN, pointsByAddress };

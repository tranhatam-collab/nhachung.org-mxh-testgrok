# nhachung.org-mxh-testgrok — STATUS

**Surface:** none live (GitHub repo only · no Pages / no Worker / no homepage)  
**Role:** Grok-generated MXH + ShareToken **sandbox scaffold** (honesty: not production Nhà Chung)  
**Updated:** 2026-11-30T19:55Z  
**Verdict:** **LICH30 FULL E2E (máy) CLOSED** · Founder **BLOCKED_FOUNDER** · **Không self-GO / không deploy / không đụng secrets / không DEPOSIT**

**Repo baseline (main):** `586f838` — `Create _redirects`  
**Audit branch:** `cursor/lich30-e2e-audit-9f2a` (safe fixes only; chưa merge / chưa deploy)

## Honesty audit (sandbox)

| Finding | Severity | Note |
|---------|----------|------|
| Incomplete scaffold | P0 | No root lock historically; no CRA `package.json` / `index.html` / build; frontend not bootable as shipped |
| Infura + contract placeholders | P0 | `YOUR_INFURA_KEY` / `0xYourContractAddress` / empty ABI — would crash or look like “wired” prod |
| `share` router never mounted | P0 | `backend/routes/share.js` unused by `server.js` |
| WalletConnect ↔ Home disconnect | P1 | Parent passed `onAccountChange`; child ignored → share always blocked |
| `ShareToken.addPoints` public | P1 | Anyone could inflate points (scaffold) |
| Like API missing Content-Type | P2 | Body never parsed |
| Live surface | — | No GH Pages, no deployments, no `*.nhachung.org` DNS for this name |

**Sibling production stack (context only — not this repo):** `nhachung-landing` · `app.nhachung.org` · `nhachung-worker`.

## Cổng máy (LICH30) — CLOSED

| Check | Result |
|-------|--------|
| `npm --prefix backend install` | OK (lockfile committed) |
| `npm run smoke` (`scripts/smoke.mjs`) | **9/9 PASS** |
| `git diff --check` | PASS (expected) |
| Frontend CRA build | **N/A** — scaffold only; no package.json for React app |
| Deploy / wrangler / secrets | **SKIPPED** (by instruction) |
| DEPOSIT / pay / Infura | **SKIPPED** — `MOCK_CHAIN=1` default; `MOCK_CHAIN=0` → 503 fail-closed |

Safe fixes on audit branch (code only):

1. **Mock API** — Express `/api/health` · `/api/meta` · `/api/posts` · `/api/share` · `/api/like/:id` · `/api/points/:addr`; in-memory store; bind `127.0.0.1`.
2. **Chain fail-closed** — removed Infura/ethers placeholders; on-chain only via `MOCK_CHAIN=1`; real chain path returns 503.
3. **CORS fail-closed** — no `*`; allowlist localhost origins only.
4. **WalletConnect** — honors `onAccountChange`; dropped hard Web3 dependency for connect path.
5. **ShareToken** — `onlyOwner` gate on `addPoints` + ownership transfer.
6. **Smoke harness** — `scripts/smoke.mjs` boots server, asserts share/like/points + CORS evil.

## Live (chỉ đọc, 2026-11-30T19:53Z)

| Probe | Result |
|-------|--------|
| GH Pages API | 404 (not enabled) |
| Deployments | `[]` |
| `tranhatam-collab.github.io/nhachung.org-mxh-testgrok` | 404 |
| `mxh-testgrok.nhachung.org` / `*.pages.dev` | DNS NXDOMAIN |

No live edge to smoke. Máy gate is local API only.

## Founder — BLOCKED_FOUNDER

Cần Founder quyết trước mọi GO/deploy/claim production:

1. **Disposition** — archive / keep as AI sandbox / or promote into real MXH product plan (separate from landing/app/worker).
2. **No self-GO** — do not publish this scaffold as `nhachung.org` surface; production remains sibling repos.
3. **If promote** — Founder owns CRA/Vite scaffold, real auth (not spoofable wallet-only), D1/worker contract, secrets inventory, and deposit/pay policy (explicitly out of LICH30).
4. **Contract** — if ever deployed, Founder must redeploy owner-gated bytecode + verify; current main still has public `addPoints` until merge.

## 3 next (máy đã xong)

1. Founder review + merge `cursor/lich30-e2e-audit-9f2a` (safe sandbox hardening) **or** supersede/archive repo.
2. Do **not** deploy; keep MOCK_CHAIN; no Infura/keys/DEPOSIT from agents.
3. If MXH product is real: greenfield against `app.nhachung.org` + `nhachung-worker` contracts — do not grow this Grok scaffold into prod.

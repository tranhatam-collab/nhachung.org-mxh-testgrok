/**
 * Legacy Grok scaffold used ethers + Infura placeholder.
 * LICH30 máy: on-chain share lives in server.js under MOCK_CHAIN only.
 * This module is retained as a no-op export so accidental requires fail closed.
 */
module.exports = function shareRouterDisabled() {
  throw new Error(
    'share router disabled: use POST /api/share on server.js (MOCK_CHAIN=1). No Infura/secrets in sandbox.',
  );
};

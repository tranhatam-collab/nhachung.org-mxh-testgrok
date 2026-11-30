import React, { useState } from 'react';

/**
 * Sandbox wallet button. Optional onAccountChange notifies parent (Home).
 * No private keys / no deposit — MetaMask eth_requestAccounts only when present.
 */
function WalletConnect({ onAccountChange }) {
  const [account, setAccount] = useState(null);
  const [error, setError] = useState(null);

  const connectWallet = async () => {
    setError(null);
    if (!window.ethereum) {
      setError('No injected wallet (sandbox may run without MetaMask).');
      return;
    }
    try {
      // Lazy import path avoided — Web3 optional; use ethereum provider directly.
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      const accounts = await window.ethereum.request({ method: 'eth_accounts' });
      const next = accounts && accounts[0] ? accounts[0] : null;
      setAccount(next);
      if (typeof onAccountChange === 'function') onAccountChange(next);
    } catch (err) {
      setError(err?.message || 'connect_failed');
    }
  };

  return (
    <div>
      <button type="button" onClick={connectWallet}>
        {account ? `Connected: ${account.slice(0, 6)}...` : 'Connect Wallet'}
      </button>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}

export default WalletConnect;

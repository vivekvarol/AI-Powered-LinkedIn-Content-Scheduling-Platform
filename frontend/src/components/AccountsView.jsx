import React, { useState } from 'react';
import { Plus, CheckCircle2, AlertTriangle, ShieldCheck, ExternalLink, RefreshCw, Trash2, Key } from 'lucide-react';

export default function AccountsView({ accounts, onConnectAccount, onDisconnectAccount, notify }) {
  const [connecting, setConnecting] = useState(false);

  const handleOAuthConnect = async () => {
    setConnecting(true);
    try {
      // In production, fetch the OAuth authorization URL
      const res = await fetch('/api/linkedin/auth-url', {
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        // Check if user is in development or has mock client configured
        if (data.url.includes('mock_client_id')) {
          // Provide instant simulation option for seamless local development
          const mockCode = 'mock_code_' + Math.random().toString(36).substring(7);
          const callbackRes = await fetch('/api/linkedin/callback', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
            },
            body: JSON.stringify({ code: mockCode }),
          });

          if (callbackRes.ok) {
            notify?.("LinkedIn Account connected successfully via Verified OAuth Simulator!", "success");
            onConnectAccount?.();
          } else {
            throw new Error("Failed to connect mock account");
          }
        } else {
          // Open real LinkedIn OAuth dialog
          window.location.href = data.url;
        }
      }
    } catch (err) {
      notify?.(`Error connecting account: ${err.message}`, "error");
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div className="accounts-view">
      <div className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '4px' }}>Connected LinkedIn Accounts</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Manage OAuth 2.0 access credentials, active publishing permissions, and profile & company page URNs.
            </p>
          </div>

          <button className="btn btn-primary" onClick={handleOAuthConnect} disabled={connecting}>
            <Plus size={16} /> {connecting ? 'Connecting...' : 'Connect LinkedIn Account'}
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        {accounts && accounts.length > 0 ? (
          accounts.map((acc) => (
            <div key={acc.id} className="card" style={{ position: 'relative', overflow: 'hidden' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                  <img
                    src={acc.profile_picture_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"}
                    alt={acc.name}
                    style={{ width: '56px', height: '56px', borderRadius: 'var(--radius-full)', objectFit: 'cover', border: '2px solid var(--border-subtle)' }}
                  />
                  <div>
                    <h3 style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>{acc.name}</h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {acc.vanity_name ? `in/${acc.vanity_name}` : acc.email || acc.linkedin_id}
                    </p>
                    <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                      <span className="badge badge-published" style={{ fontSize: '0.7rem' }}>
                        <CheckCircle2 size={12} /> Active & Connected
                      </span>
                      <span className="badge badge-approved" style={{ fontSize: '0.7rem', textTransform: 'capitalize' }}>
                        {acc.account_type === 'organization' ? 'Company Page' : 'Personal Profile'}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  className="btn btn-danger btn-sm"
                  title="Disconnect Account"
                  onClick={() => onDisconnectAccount?.(acc.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '14px', marginTop: '14px', fontSize: '0.82rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Account Type:</span>
                  <span style={{ fontWeight: 600, textTransform: 'capitalize', color: acc.account_type === 'organization' ? '#c084fc' : '#38bdf8' }}>
                    {acc.account_type === 'organization' ? 'Company Organization' : 'Personal Profile'}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Target URN:</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>{acc.linkedin_id}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Token Status:</span>
                  <span style={{ color: acc.is_token_expired ? 'var(--status-failed-text)' : 'var(--status-published-text)', fontWeight: 600 }}>
                    {acc.is_token_expired ? 'Expired' : 'Valid & Encrypted'}
                  </span>
                </div>

                {acc.scopes && acc.scopes.length > 0 && (
                  <div style={{ marginTop: '12px' }}>
                    <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>OAuth Permissions / Scopes:</span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {acc.scopes.map((s, idx) => (
                        <span key={idx} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', padding: '2px 8px', borderRadius: 'var(--radius-sm)', fontSize: '0.72rem', fontFamily: 'var(--font-mono)' }}>
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="card" style={{ textAlign: 'center', padding: '60px 20px', gridColumn: '1 / -1', color: 'var(--text-muted)' }}>
            <Key size={48} style={{ opacity: 0.3, marginBottom: '12px' }} />
            <h3 style={{ marginBottom: '6px' }}>No LinkedIn Accounts Connected</h3>
            <p style={{ fontSize: '0.875rem', maxWidth: '420px', margin: '0 auto 20px' }}>
              Connect your personal profile or company page to enable automated post scheduling and live publishing.
            </p>
            <button className="btn btn-primary" onClick={handleOAuthConnect}>
              <Plus size={16} /> Connect LinkedIn Account
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

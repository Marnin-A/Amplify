'use client';

import { useCallback, useEffect, useState } from 'react';

interface QueueApplication {
  id: string;
  artistName: string;
  city: string | null;
  genre: string | null;
  spotifyUrl: string;
  spotifyId: string;
  monthlyListeners: number | null;
  status: 'pending' | 'approved' | 'rejected';
  decisionReason: string | null;
  createdAt: string;
}

export function AdminConsole() {
  const [statusFilter, setStatusFilter] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [items, setItems] = useState<QueueApplication[]>([]);
  const [feedback, setFeedback] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [reasonById, setReasonById] = useState<Record<string, string>>({});

  const loadQueue = useCallback(async (status: 'pending' | 'approved' | 'rejected') => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/v1/admin/applications?status=${status}`, {
        cache: 'no-store'
      });
      const payload = (await response.json()) as {
        applications?: QueueApplication[];
        error?: { code?: string; message?: string };
      };
      if (!response.ok) {
        setItems([]);
        setError(
          `${payload.error?.code ?? 'AUTH_REQUIRED'}: ${payload.error?.message ?? 'Admin MFA session required.'}`
        );
        return;
      }
      setItems(payload.applications ?? []);
    } catch {
      setError('Failed to reach admin queue endpoint.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue(statusFilter);
  }, [loadQueue, statusFilter]);

  async function handleDecision(id: string, decision: 'approve' | 'reject') {
    setFeedback('');
    setError('');
    const decisionReason = (reasonById[id] ?? '').trim();
    if (decisionReason.length < 3) {
      setError('Enter a plain-language decision reason (>= 3 chars) for the audit log.');
      return;
    }

    try {
      const response = await fetch(`/api/v1/admin/applications/${id}/${decision}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decisionReason })
      });
      const payload = (await response.json()) as {
        error?: { message?: string };
        slug?: string;
      };
      if (!response.ok) {
        setError(payload.error?.message ?? `Failed to ${decision} application.`);
        return;
      }
      setFeedback(
        decision === 'approve'
          ? `Approved application ${id} (created artist slug: ${payload.slug ?? 'ok'}). Audit log written.`
          : `Rejected application ${id} and scheduled 90-day PII retention deletion. Audit log written.`
      );
      await loadQueue(statusFilter);
    } catch {
      setError('Network error while recording review decision.');
    }
  }

  return (
    <div>
      <div className="banner" role="note">
        <strong className="mono">ADMIN MFA REQUIRED (BLUEPRINT §11.2):</strong> All{' '}
        <code>/api/v1/admin/*</code> mutations enforce an authenticated <code>httpOnly</code>{' '}
        session cookie with role <code>admin</code>/<code>reviewer</code>, TOTP MFA verification,
        and append-only <code>audit_logs</code> recording.
      </div>

      <div className="filter-bar" role="tablist" aria-label="Application review status">
        {(['pending', 'approved', 'rejected'] as const).map((status) => (
          <button
            key={status}
            type="button"
            className={`filter-pill ${statusFilter === status ? 'filter-pill-active' : ''}`}
            onClick={() => setStatusFilter(status)}
          >
            {status}
          </button>
        ))}
        <button type="button" className="btn" onClick={() => void loadQueue(statusFilter)}>
          Refresh
        </button>
      </div>

      {error && (
        <div className="banner banner-error" role="alert">
          {error}
        </div>
      )}
      {feedback && (
        <div className="banner banner-success" role="status">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="card muted">Loading review queue...</div>
      ) : items.length === 0 ? (
        <div className="card muted">
          No applications in the <code>{statusFilter}</code> queue (or awaiting authenticated MFA
          admin session).
        </div>
      ) : (
        <div className="grid">
          {items.map((item) => (
            <div key={item.id} className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">{item.artistName}</h2>
                  <div className="muted">
                    {item.city ?? 'Unspecified city'} &middot; {item.genre ?? 'Unspecified genre'}
                  </div>
                </div>
                <span className="badge">{item.status}</span>
              </div>

              <div className="meta-list">
                <span>Spotify ID: {item.spotifyId}</span>
                <span>Submitted: {item.createdAt.slice(0, 10)}</span>
                {item.monthlyListeners !== null && (
                  <span>Self-reported listeners: {item.monthlyListeners.toLocaleString()}</span>
                )}
              </div>

              {item.status === 'pending' && (
                <div className="section">
                  <div className="field">
                    <label htmlFor={`reason-${item.id}`} className="label">
                      Required Audit Decision Reason
                    </label>
                    <input
                      id={`reason-${item.id}`}
                      className="input"
                      value={reasonById[item.id] ?? ''}
                      onChange={(e) =>
                        setReasonById((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="e.g. Verified Spotify artist ID and email ownership proof"
                    />
                  </div>
                  <div className="btn-row section">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => void handleDecision(item.id, 'approve')}
                    >
                      Approve &amp; Create Profile
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => void handleDecision(item.id, 'reject')}
                    >
                      Reject with Reason
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

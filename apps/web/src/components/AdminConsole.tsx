'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, RefreshCw, ShieldAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type QueueStatus = 'pending' | 'approved' | 'rejected';

interface QueueApplication {
  id: string;
  artistName: string;
  city: string | null;
  genre: string | null;
  spotifyUrl: string;
  spotifyId: string;
  monthlyListeners: number | null;
  status: QueueStatus;
  decisionReason: string | null;
  createdAt: string;
}

export function AdminConsole() {
  const [statusFilter, setStatusFilter] = useState<QueueStatus>('pending');
  const [items, setItems] = useState<QueueApplication[]>([]);
  const [feedback, setFeedback] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [reasonById, setReasonById] = useState<Record<string, string>>({});

  const loadQueue = useCallback(async (status: QueueStatus) => {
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
    <div className="space-y-5">
      <Alert variant="info">
        <ShieldAlert className="h-4 w-4" />
        <AlertTitle>Admin MFA Required (Blueprint §11.2)</AlertTitle>
        <AlertDescription>
          All <code>/api/v1/admin/*</code> mutations enforce an authenticated{' '}
          <code>httpOnly</code> session cookie with role <code>admin</code>/<code>reviewer</code>,
          TOTP MFA verification, and append-only <code>audit_logs</code> recording.
        </AlertDescription>
      </Alert>

      <Tabs
        value={statusFilter}
        onValueChange={(value) => setStatusFilter(value as QueueStatus)}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList aria-label="Application review status">
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="rejected">Rejected</TabsTrigger>
          </TabsList>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadQueue(statusFilter)}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>

        {error && (
          <Alert variant="destructive" className="mt-4">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Queue Access / Action Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {feedback && (
          <Alert variant="success" className="mt-4">
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle>Decision Recorded</AlertTitle>
            <AlertDescription>{feedback}</AlertDescription>
          </Alert>
        )}

        {(['pending', 'approved', 'rejected'] as const).map((tabStatus) => (
          <TabsContent key={tabStatus} value={tabStatus}>
            {loading ? (
              <Card tone="paper">
                <CardContent className="p-6 font-mono text-xs text-poster-navy/70">
                  Loading {tabStatus} review queue...
                </CardContent>
              </Card>
            ) : items.length === 0 ? (
              <Card tone="paper">
                <CardContent className="p-6 text-sm text-poster-navy/80">
                  No applications in the <code>{tabStatus}</code> queue (or awaiting authenticated
                  MFA admin session).
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {items.map((item) => (
                  <Card key={item.id} tone="paper">
                    <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
                      <div>
                        <CardTitle>{item.artistName}</CardTitle>
                        <CardDescription className="mt-0.5 font-mono text-[11px] uppercase">
                          {item.city ?? 'Unspecified city'} &middot;{' '}
                          {item.genre ?? 'Unspecified genre'}
                        </CardDescription>
                      </div>
                      <Badge
                        variant={
                          item.status === 'approved'
                            ? 'verified'
                            : item.status === 'rejected'
                              ? 'restricted'
                              : 'synthetic'
                        }
                      >
                        {item.status}
                      </Badge>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      <div className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs text-poster-navy/80">
                        <span>Spotify ID: {item.spotifyId}</span>
                        <span>Submitted: {item.createdAt.slice(0, 10)}</span>
                        {item.monthlyListeners !== null && (
                          <span>
                            Self-reported listeners: {item.monthlyListeners.toLocaleString()}
                          </span>
                        )}
                      </div>

                      {item.status === 'pending' && (
                        <>
                          <Separator />
                          <div className="space-y-3">
                            <div className="space-y-1.5">
                              <Label htmlFor={`reason-${item.id}`}>
                                Required Audit Decision Reason
                              </Label>
                              <Input
                                id={`reason-${item.id}`}
                                value={reasonById[item.id] ?? ''}
                                onChange={(e) =>
                                  setReasonById((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.value
                                  }))
                                }
                                placeholder="e.g. Verified Spotify artist ID and email ownership proof"
                              />
                            </div>
                            <div className="flex flex-wrap gap-2.5">
                              <Button
                                type="button"
                                variant="mint"
                                onClick={() => void handleDecision(item.id, 'approve')}
                              >
                                Approve &amp; Create Profile
                              </Button>
                              <Button
                                type="button"
                                variant="destructive"
                                onClick={() => void handleDecision(item.id, 'reject')}
                              >
                                Reject with Reason
                              </Button>
                            </div>
                          </div>
                        </>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

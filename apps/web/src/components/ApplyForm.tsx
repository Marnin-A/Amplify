'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';

interface SubmitState {
  kind: 'idle' | 'submitting' | 'success' | 'error';
  message: string;
}

export function ApplyForm() {
  const [artistName, setArtistName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [genre, setGenre] = useState('');
  const [spotifyUrl, setSpotifyUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [monthlyListeners, setMonthlyListeners] = useState('');
  const [bio, setBio] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(''); // honeypot
  const [state, setState] = useState<SubmitState>({ kind: 'idle', message: '' });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState({ kind: 'submitting', message: 'Submitting claim for human review...' });

    const idempotencyKey =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `claim-${Date.now()}`;

    try {
      const response = await fetch('/api/v1/artist/claims', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey
        },
        body: JSON.stringify({
          artistName,
          email,
          phone: phone || null,
          city: city || null,
          genre: genre || null,
          spotifyUrl,
          youtubeUrl: youtubeUrl || null,
          monthlyListeners: monthlyListeners ? Number(monthlyListeners) : null,
          bio: bio || null,
          consent,
          consentVersion: 'ndpa-2026-v1',
          website
        })
      });

      const payload = (await response.json()) as {
        message?: string;
        application?: { id: string };
        error?: { message?: string; details?: Array<{ field?: string; message?: string }> };
      };

      if (!response.ok) {
        const detailText = payload.error?.details
          ?.map((d) => `${d.field ?? 'field'}: ${d.message ?? 'invalid'}`)
          .join(' | ');
        setState({
          kind: 'error',
          message: detailText
            ? `${payload.error?.message ?? 'Validation failed'} (${detailText})`
            : (payload.error?.message ?? 'Could not submit application.')
        });
        return;
      }

      setState({
        kind: 'success',
        message: `${payload.message ?? 'Application submitted.'} Reference: ${payload.application?.id ?? 'recorded'}.`
      });
      setArtistName('');
      setEmail('');
      setPhone('');
      setCity('');
      setGenre('');
      setSpotifyUrl('');
      setYoutubeUrl('');
      setMonthlyListeners('');
      setBio('');
      setConsent(false);
    } catch {
      setState({
        kind: 'error',
        message: 'Network error while submitting claim. Please try again.'
      });
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      {state.kind === 'error' && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Submission Error</AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      {state.kind === 'success' && (
        <Alert variant="success">
          <CheckCircle2 className="h-4 w-4" />
          <AlertTitle>Claim Received</AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}

      {/* Honeypot field hidden off-screen */}
      <div className="hp-field" aria-hidden="true">
        <label htmlFor="claim-website">Website</label>
        <input
          id="claim-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="claim-artist-name">Artist / Stage Name *</Label>
        <Input
          id="claim-artist-name"
          required
          maxLength={80}
          value={artistName}
          onChange={(e) => setArtistName(e.target.value)}
          placeholder="e.g. Koda Velo"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="claim-email">Contact Email *</Label>
          <Input
            id="claim-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="team@artist.example"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="claim-phone">Phone (Optional)</Label>
          <Input
            id="claim-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+234 800 000 0000"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="claim-city">City / Scene</Label>
          <Input
            id="claim-city"
            maxLength={80}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Lagos, Port Harcourt, Abuja, Benin City..."
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="claim-genre">Genre(s)</Label>
          <Input
            id="claim-genre"
            maxLength={120}
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            placeholder="Alté, Street-hop, Afro-fusion"
          />
        </div>
      </div>

      <Separator />

      <div className="space-y-2">
        <Label htmlFor="claim-spotify">Spotify Artist URL *</Label>
        <Input
          id="claim-spotify"
          type="url"
          required
          value={spotifyUrl}
          onChange={(e) => setSpotifyUrl(e.target.value)}
          placeholder="https://open.spotify.com/artist/<22-char-id>"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="claim-youtube">YouTube Channel URL (Optional)</Label>
          <Input
            id="claim-youtube"
            type="url"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="https://www.youtube.com/channel/UC... or /@handle"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="claim-listeners">Self-Reported Monthly Listeners (Optional)</Label>
          <Input
            id="claim-listeners"
            type="number"
            min={0}
            value={monthlyListeners}
            onChange={(e) => setMonthlyListeners(e.target.value)}
            placeholder="Requires dashboard evidence before scoring"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="claim-bio">Short Bio (Plain Text Only)</Label>
        <Textarea
          id="claim-bio"
          maxLength={800}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Tell listeners about your sound and city. Raw HTML is stripped."
        />
      </div>

      <Separator />

      <div className="flex items-start gap-3 rounded-[4px] border-2 border-poster-navy bg-poster-cream p-4">
        <Checkbox
          id="claim-consent"
          checked={consent}
          onCheckedChange={(checked) => setConsent(checked === true)}
          className="mt-0.5"
        />
        <label htmlFor="claim-consent" className="cursor-pointer text-xs leading-relaxed text-poster-navy">
          I explicitly consent under the{' '}
          <Link
            href="/privacy"
            className="font-bold text-poster-blue underline decoration-2 underline-offset-2 hover:text-poster-vermilion"
          >
            UG Market NDPA 2023 Privacy Notice (ndpa-2026-v1)
          </Link>{' '}
          to review of this application and storage of contact/profile records in EU-hosted
          infrastructure. I confirm I am 18+ (or have verifiable guardian consent) and understand
          submitted numbers are labelled self-reported until reviewed.
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button type="submit" size="lg" disabled={state.kind === 'submitting'}>
          {state.kind === 'submitting' ? 'Submitting...' : 'Submit Claim for Review'}
        </Button>
      </div>
    </form>
  );
}

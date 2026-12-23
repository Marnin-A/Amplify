'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';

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
    <form className="form" onSubmit={handleSubmit} noValidate>
      {state.kind === 'error' && (
        <div className="banner banner-error" role="alert">
          {state.message}
        </div>
      )}
      {state.kind === 'success' && (
        <div className="banner banner-success" role="status">
          {state.message}
        </div>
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

      <div className="field">
        <label htmlFor="claim-artist-name" className="label">
          Artist / Stage Name *
        </label>
        <input
          id="claim-artist-name"
          className="input"
          required
          maxLength={80}
          value={artistName}
          onChange={(e) => setArtistName(e.target.value)}
          placeholder="e.g. Koda Velo"
        />
      </div>

      <div className="grid grid-2">
        <div className="field">
          <label htmlFor="claim-email" className="label">
            Contact Email *
          </label>
          <input
            id="claim-email"
            type="email"
            className="input"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="team@artist.example"
          />
        </div>

        <div className="field">
          <label htmlFor="claim-phone" className="label">
            Phone (Optional)
          </label>
          <input
            id="claim-phone"
            type="tel"
            className="input"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+234 800 000 0000"
          />
        </div>
      </div>

      <div className="grid grid-2">
        <div className="field">
          <label htmlFor="claim-city" className="label">
            City / Scene
          </label>
          <input
            id="claim-city"
            className="input"
            maxLength={80}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Lagos, Port Harcourt, Abuja, Benin City..."
          />
        </div>

        <div className="field">
          <label htmlFor="claim-genre" className="label">
            Genre(s)
          </label>
          <input
            id="claim-genre"
            className="input"
            maxLength={120}
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            placeholder="Alté, Street-hop, Afro-fusion"
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="claim-spotify" className="label">
          Spotify Artist URL *
        </label>
        <input
          id="claim-spotify"
          type="url"
          className="input"
          required
          value={spotifyUrl}
          onChange={(e) => setSpotifyUrl(e.target.value)}
          placeholder="https://open.spotify.com/artist/<22-char-id>"
        />
      </div>

      <div className="grid grid-2">
        <div className="field">
          <label htmlFor="claim-youtube" className="label">
            YouTube Channel URL (Optional)
          </label>
          <input
            id="claim-youtube"
            type="url"
            className="input"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="https://www.youtube.com/channel/UC... or /@handle"
          />
        </div>

        <div className="field">
          <label htmlFor="claim-listeners" className="label">
            Self-Reported Monthly Listeners (Optional)
          </label>
          <input
            id="claim-listeners"
            type="number"
            min={0}
            className="input"
            value={monthlyListeners}
            onChange={(e) => setMonthlyListeners(e.target.value)}
            placeholder="Requires dashboard evidence before scoring"
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="claim-bio" className="label">
          Short Bio (Plain Text Only)
        </label>
        <textarea
          id="claim-bio"
          className="textarea"
          maxLength={800}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Tell listeners about your sound and city. Raw HTML is stripped."
        />
      </div>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
        />
        <span>
          I explicitly consent under the{' '}
          <Link href="/privacy" className="inline-link">
            UG MARKET NDPA 2023 Privacy Notice (ndpa-2026-v1)
          </Link>{' '}
          to review of this application and storage of contact/profile records in EU-hosted
          infrastructure. I understand submitted numbers are labelled self-reported until reviewed.
        </span>
      </label>

      <div className="btn-row">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={state.kind === 'submitting'}
        >
          {state.kind === 'submitting' ? 'Submitting...' : 'Submit Claim for Review'}
        </button>
      </div>
    </form>
  );
}

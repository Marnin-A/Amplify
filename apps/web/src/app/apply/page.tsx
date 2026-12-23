import { ApplyForm } from '@/components/ApplyForm.tsx';

export default function ApplyPage() {
  return (
    <div>
      <p className="eyebrow">ARTIST PORTAL &middot; PROFILE CLAIM &amp; INTAKE</p>
      <h1 className="page-title">Claim or Submit an Artist Profile</h1>
      <p className="lead">
        Submit your canonical platform links for human verification. Once approved, you can upload
        Spotify for Artists, YouTube Studio, Boomplay, or Audiomack dashboard exports to build
        dated, provenance-backed metric snapshots.
      </p>

      <div className="card">
        <ApplyForm />
      </div>
    </div>
  );
}

import { AdminConsole } from '@/components/AdminConsole.tsx';

export default function AdminPage() {
  return (
    <div>
      <p className="eyebrow">OPERATIONS &middot; MFA-PROTECTED REVIEW CONSOLE</p>
      <h1 className="page-title">Admin Review Queue</h1>
      <p className="lead">
        Review incoming artist claims, verify account ownership, and record immutable
        provenance-backed metric snapshots. Every decision writes an append-only audit event.
      </p>

      <AdminConsole />
    </div>
  );
}

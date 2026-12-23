import { getDataSources } from '@/lib/data-service.ts';

export const dynamic = 'force-dynamic';

export default async function DataSourcesPage() {
  const sources = await getDataSources();

  return (
    <div>
      <p className="eyebrow">DATA RIGHTS GATE &middot; BLUEPRINT §5</p>
      <h1 className="page-title">Data Sources &amp; Rights Register</h1>
      <p className="lead">
        An API key is not permission to republish metrics or compute a public ranking. Every data
        adapter enforces explicit <code>publicDisplay</code> and <code>derivativeScore</code>{' '}
        rights gates before any observation can reach a public profile or score.
      </p>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Source</th>
              <th>Licence Status</th>
              <th>Grade</th>
              <th>Public Display</th>
              <th>Derivative Score</th>
              <th>Notes &amp; Limitations</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((src) => (
              <tr key={src.key}>
                <td>
                  <strong>{src.name}</strong>
                  <div className="mono muted">{src.key}</div>
                </td>
                <td className="mono">{src.licenceStatus}</td>
                <td>
                  <span className="badge">Grade {src.reliabilityTier}</span>
                </td>
                <td>
                  <span
                    className={`badge ${src.publicDisplayAllowed ? 'badge-verified' : 'badge-restricted'}`}
                  >
                    {src.publicDisplayAllowed ? 'Allowed' : 'Restricted'}
                  </span>
                </td>
                <td>
                  <span
                    className={`badge ${src.derivativeScoreAllowed ? 'badge-verified' : 'badge-restricted'}`}
                  >
                    {src.derivativeScoreAllowed ? 'Allowed' : 'Blocked'}
                  </span>
                </td>
                <td className="muted">{src.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

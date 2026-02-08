import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function UserDashboard() {
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getMyDatasets()
      .then(d => setDatasets(d.datasets))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <div className="page-header">
        <h1>My Datasets</h1>
      </div>

      {datasets.length === 0 ? (
        <div className="card">
          <p style={{ color: 'var(--text-muted)' }}>
            No datasets have been assigned to you yet. Contact your administrator.
          </p>
        </div>
      ) : (
        <div className="stat-cards">
          {datasets.map(ds => (
            <Link key={ds.id} to={`/datasets/${ds.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="stat-card" style={{ cursor: 'pointer' }}>
                <div className="value" style={{ fontSize: 18 }}>{ds.name}</div>
                <div className="label" style={{ marginTop: 8 }}>
                  {ds.row_count.toLocaleString()} rows &middot; {JSON.parse(ds.columns).length} columns
                </div>
                <div className="label">{new Date(ds.created_at).toLocaleDateString()}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

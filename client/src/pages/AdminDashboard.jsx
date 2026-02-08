import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [datasets, setDatasets] = useState([]);

  useEffect(() => {
    api.getUsers().then(d => setUsers(d.users)).catch(() => {});
    api.getDatasets().then(d => setDatasets(d.datasets)).catch(() => {});
  }, []);

  const totalRows = datasets.reduce((sum, ds) => sum + ds.row_count, 0);

  return (
    <div>
      <div className="page-header">
        <h1>Admin Dashboard</h1>
      </div>

      <div className="stat-cards">
        <div className="stat-card">
          <div className="value">{users.length}</div>
          <div className="label">Total Users</div>
        </div>
        <div className="stat-card">
          <div className="value">{datasets.length}</div>
          <div className="label">Datasets</div>
        </div>
        <div className="stat-card">
          <div className="value">{totalRows.toLocaleString()}</div>
          <div className="label">Total Rows</div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginBottom: 16 }}>Recent Datasets</h2>
        {datasets.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>
            No datasets yet. <Link to="/datasets">Upload one</Link>
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Rows</th>
                <th>Columns</th>
                <th>Uploaded</th>
              </tr>
            </thead>
            <tbody>
              {datasets.slice(0, 5).map(ds => (
                <tr key={ds.id}>
                  <td><Link to={`/datasets/${ds.id}`}>{ds.name}</Link></td>
                  <td>{ds.row_count.toLocaleString()}</td>
                  <td>{JSON.parse(ds.columns).length}</td>
                  <td>{new Date(ds.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState('');
  const [dragover, setDragover] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileRef = useRef(null);

  const load = () => api.getDatasets().then(d => setDatasets(d.datasets));

  useEffect(() => { load(); }, []);

  const handleUpload = async (file) => {
    if (!file) return;
    setError('');
    setUploading(true);
    setProgress('Uploading and processing...');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', name || file.name);

    try {
      const result = await api.uploadDataset(formData);
      setSuccess(`Uploaded "${result.name}" — ${result.row_count.toLocaleString()} rows, ${result.columns.length} columns`);
      setTimeout(() => setSuccess(''), 5000);
      setName('');
      if (fileRef.current) fileRef.current.value = '';
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      setProgress('');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this dataset and all its data?')) return;
    try {
      await api.deleteDataset(id);
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragover(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  };

  return (
    <div>
      <div className="page-header">
        <h1>Datasets</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <h2 style={{ marginBottom: 16 }}>Upload Dataset</h2>
        <div className="form-group">
          <label>Dataset Name (optional)</label>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="My Sales Data"
          />
        </div>
        <div
          className={`upload-zone ${dragover ? 'dragover' : ''}`}
          onDragOver={e => { e.preventDefault(); setDragover(true); }}
          onDragLeave={() => setDragover(false)}
          onDrop={onDrop}
          onClick={() => fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.tsv"
            style={{ display: 'none' }}
            onChange={e => handleUpload(e.target.files[0])}
          />
          {uploading ? (
            <p>{progress}</p>
          ) : (
            <>
              <p style={{ fontSize: 16, fontWeight: 500 }}>
                Drop a CSV or TSV file here, or click to browse
              </p>
              <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>
                Up to 500 MB supported
              </p>
            </>
          )}
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginBottom: 16 }}>All Datasets</h2>
        {datasets.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No datasets uploaded yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>File</th>
                <th>Rows</th>
                <th>Columns</th>
                <th>Uploaded</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {datasets.map(ds => (
                <tr key={ds.id}>
                  <td><Link to={`/datasets/${ds.id}`}>{ds.name}</Link></td>
                  <td>{ds.original_name}</td>
                  <td>{ds.row_count.toLocaleString()}</td>
                  <td>{JSON.parse(ds.columns).length}</td>
                  <td>{new Date(ds.created_at).toLocaleDateString()}</td>
                  <td>
                    <button className="btn-danger" onClick={() => handleDelete(ds.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

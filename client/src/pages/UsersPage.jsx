import { useState, useEffect } from 'react';
import { api } from '../api';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [datasets, setDatasets] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [assignUser, setAssignUser] = useState(null);
  const [assignedIds, setAssignedIds] = useState([]);
  const [form, setForm] = useState({ username: '', email: '', password: '', role: 'user' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = () => {
    api.getUsers().then(d => setUsers(d.users));
    api.getDatasets().then(d => setDatasets(d.datasets));
  };

  useEffect(load, []);

  const openCreate = () => {
    setEditUser(null);
    setForm({ username: '', email: '', password: '', role: 'user' });
    setError('');
    setShowModal(true);
  };

  const openEdit = (u) => {
    setEditUser(u);
    setForm({ username: u.username, email: u.email, password: '', role: u.role });
    setError('');
    setShowModal(true);
  };

  const openAssign = async (u) => {
    setAssignUser(u);
    const data = await api.getUserDatasets(u.id);
    setAssignedIds(data.datasets.map(d => d.id));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editUser) {
        const body = { username: form.username, email: form.email, role: form.role };
        if (form.password) body.password = form.password;
        await api.updateUser(editUser.id, body);
      } else {
        await api.createUser(form);
      }
      setShowModal(false);
      setSuccess(editUser ? 'User updated' : 'User created');
      setTimeout(() => setSuccess(''), 3000);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this user?')) return;
    try {
      await api.deleteUser(id);
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAssignSave = async () => {
    try {
      await api.assignDatasets(assignUser.id, assignedIds);
      setAssignUser(null);
      setSuccess('Datasets assigned');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleDataset = (dsId) => {
    setAssignedIds(prev =>
      prev.includes(dsId) ? prev.filter(id => id !== dsId) : [...prev, dsId]
    );
  };

  return (
    <div>
      <div className="page-header">
        <h1>Users</h1>
        <button className="btn-primary" onClick={openCreate}>Add User</button>
      </div>

      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Username</th>
              <th>Email</th>
              <th>Role</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td>{u.username}</td>
                <td>{u.email}</td>
                <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                <td>{new Date(u.created_at).toLocaleDateString()}</td>
                <td style={{ display: 'flex', gap: 4 }}>
                  <button className="btn-secondary" onClick={() => openEdit(u)}>Edit</button>
                  <button className="btn-secondary" onClick={() => openAssign(u)}>Assign Data</button>
                  <button className="btn-danger" onClick={() => handleDelete(u.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editUser ? 'Edit User' : 'Create User'}</h2>
            {error && <div className="alert alert-error">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Username</label>
                <input value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label>Password {editUser && '(leave blank to keep current)'}</label>
                <input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} {...(!editUser && { required: true })} />
              </div>
              <div className="form-group">
                <label>Role</label>
                <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">{editUser ? 'Save' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Datasets Modal */}
      {assignUser && (
        <div className="modal-backdrop" onClick={() => setAssignUser(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Assign Datasets to {assignUser.username}</h2>
            {datasets.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No datasets available. Upload one first.</p>
            ) : (
              <div className="checkbox-list">
                {datasets.map(ds => (
                  <label key={ds.id}>
                    <input
                      type="checkbox"
                      checked={assignedIds.includes(ds.id)}
                      onChange={() => toggleDataset(ds.id)}
                    />
                    {ds.name} ({ds.row_count} rows)
                  </label>
                ))}
              </div>
            )}
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setAssignUser(null)}>Cancel</button>
              <button className="btn-primary" onClick={handleAssignSave}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

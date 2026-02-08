import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <h2>Dataset Portal</h2>
        <nav>
          {user.role === 'admin' ? (
            <>
              <NavLink to="/" end className={({ isActive }) => isActive ? 'active' : ''}>
                Dashboard
              </NavLink>
              <NavLink to="/users" className={({ isActive }) => isActive ? 'active' : ''}>
                Users
              </NavLink>
              <NavLink to="/datasets" className={({ isActive }) => isActive ? 'active' : ''}>
                Datasets
              </NavLink>
            </>
          ) : (
            <NavLink to="/" end className={({ isActive }) => isActive ? 'active' : ''}>
              My Datasets
            </NavLink>
          )}
        </nav>
        <div className="user-info">
          <div>{user.username} <span className={`badge badge-${user.role}`}>{user.role}</span></div>
          <button onClick={handleLogout} className="btn-secondary" style={{ marginTop: 8, width: '100%' }}>
            Log out
          </button>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}

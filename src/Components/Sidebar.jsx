import { Link, useNavigate, useLocation } from 'react-router-dom';

import { useEffect, useState } from 'react';

import '../styles/sidebar.css';

export default function Sidebar() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  const location = useLocation(); 

  useEffect(() => {
    const token = localStorage.getItem('token');
    setIsLoggedIn(!!token);
    if (!token) { setUser(null); return; }

    fetch('http://localhost:3001/api/profile', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.ok ? r.json() : Promise.reject(r))
      .then(data => setUser(data))          
      .catch(() => setUser(null));
  }, [location.key]);  

  const handleLogout = () => {
    localStorage.removeItem('token');
    setIsLoggedIn(false);
    setUser(null);
    navigate('/');
    window.location.reload();
  };

  const isAdmin = user?.role === 'ADMIN';

  return (
    <div className="sidebar">
      <div className="top-section">
        <div className="logo">
          <Link to="/"><img src="/vgdb_logo.png" alt="logo" /></Link>
        </div>

        <div className="top-section">
          <Link to="/" className="sidebar-link-button">Home</Link>

          {isLoggedIn && !isAdmin && (
            <Link to="/my-games" className="sidebar-link-button">My Games</Link>
          )}

          {isLoggedIn && isAdmin && (
            <Link to="/manage" className="sidebar-link-button">Manage</Link>
          )}
        </div>
      </div>

      <div className="bottom-section">
        {isLoggedIn ? (
          <>
            {!isAdmin && (
              <Link to="/my-profile" className="sidebar-link-button">My Profile</Link>
            )}
            <button onClick={handleLogout} className="sidebar-link-button">Log out</button>
          </>
        ) : (
          <>
            <Link to="/login" className="sidebar-link-button">Log in</Link>
            <Link to="/register" className="sidebar-link-button">Sign up</Link>
          </>
        )}
      </div>
    </div>
  );
}

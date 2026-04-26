import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Navbar.css';

const Navbar = () => {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    { path: '/', label: 'Journey Planner' },
    { path: '/track', label: 'Live Tracking' },
    { path: '/routes', label: 'Routes' },
    { path: '/stops', label: 'Stops' },
  ];

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/" className="brand-link">
          <div className="brand-icon">
            <span className="brand-bus">🚌</span>
          </div>
          <div className="brand-text">
            <span className="brand-title">KARACHI</span>
            <span className="brand-subtitle">RED BUS BRT</span>
          </div>
        </Link>
      </div>

      <button className="nav-toggle" onClick={() => setMenuOpen(!menuOpen)}>
        <span></span><span></span><span></span>
      </button>

      <div className={`nav-links ${menuOpen ? 'open' : ''}`}>
        {links.map(link => (
          <Link
            key={link.path}
            to={link.path}
            className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
            onClick={() => setMenuOpen(false)}
          >
            {link.label}
          </Link>
        ))}
        <Link to="/admin/login" className="nav-admin-btn" onClick={() => setMenuOpen(false)}>
          Admin
        </Link>
      </div>
    </nav>
  );
};

export default Navbar;

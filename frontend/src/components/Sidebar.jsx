import { NavLink, Link } from 'react-router-dom';
import Icon from './Icon';
import { navFor } from '../nav';

// Replaces the old prop-based Sidebar: NavLink gives real URLs, back/forward and active state.
export default function Sidebar({ role, onLogout }) {
  return (
    <aside className="sidebar">
      <Link to="/" className="sidebar-logo" title="Go to home page" style={{ display: 'block', textDecoration: 'none', color: 'inherit' }}><h1>⚕️ LessTab</h1><p>Healthcare Management</p></Link>
      <nav className="sidebar-nav">
        <div className="nav-section">Menu</div>
        {navFor(role).map(n => (
          <NavLink key={n.key} to={n.path} end={n.end} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            <span className="nav-icon">{n.icon}</span>{n.label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <div className="sidebar-user" onClick={onLogout}>
          <div className="sidebar-user-info"><p>{role}</p><span>Sign out</span></div>
          <Icon name="logout" size={14} />
        </div>
      </div>
    </aside>
  );
}

import { Link, useLocation } from 'react-router-dom';
import { useStore } from '../store';

const orgLinks = [
  { to: '/organizer/dashboard', label: 'Dashboard' },
  { to: '/organizer/registrations', label: 'Registrations' },
  { to: '/organizer/tasks', label: 'Task Board' },
  { to: '/organizer/volunteers', label: 'Volunteers' },
  { to: '/organizer/notifications', label: 'Notifications' },
  { to: '/volunteer/timing', label: 'Race Timing' },
];

const volLinks = [
  { to: '/volunteer/tasks', label: 'My Tasks' },
  { to: '/volunteer/scanner', label: 'BIB Scanner' },
  { to: '/volunteer/registrations', label: 'Registrations' },
  { to: '/volunteer/timing', label: 'Race Timing' },
];

export default function AppSidebar({ role }) {
  const location = useLocation();
  const user = useStore(s => s.user);
  const actualRole = user?.role || role || 'organizer';
  const links = actualRole === 'volunteer' ? volLinks : orgLinks;
  const brand = actualRole === 'volunteer' ? 'VOLUNTEER' : 'ORGANIZER';

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-brand">
          Marathon<span style={{ color: '#4F46E5' }}>Nexus</span>
        </div>
        <div className="text-[10px] text-neutral-400 font-semibold uppercase tracking-widest mt-0.5">
          {brand}
        </div>
      </div>

      {user && (
        <div className="px-5 py-3 border-b border-neutral-100">
          <div className="text-xs text-neutral-400">Signed in as</div>
          <div className="text-xs font-semibold text-neutral-700 truncate mt-0.5">{user.name || user.email}</div>
        </div>
      )}

      <nav className="sidebar-section space-y-0.5">
        {links.map(link => {
          const active = location.pathname === link.to || location.pathname.startsWith(link.to + '/');
          return (
            <Link
              key={link.to}
              to={link.to}
              className={active ? 'nav-link-active' : 'nav-link'}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <button
          onClick={() => { useStore.getState().logout(); window.location.href = '/login'; }}
          className="nav-link w-full text-left text-red-500 hover:text-red-600 hover:bg-red-50"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}

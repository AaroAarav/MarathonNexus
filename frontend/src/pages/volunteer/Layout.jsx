import { Link, useLocation } from 'react-router-dom';
import { useStore } from '../../store';

export default function Layout({ children }) {
  const location = useLocation();
  const user = useStore(state => state.user);

  return (
    <div className="min-h-screen bg-apple-bg text-apple-text flex">
      {/* Sidebar - Sleek White Glassmorphic */}
      <div className="w-64 bg-white/80 backdrop-blur-xl border-r border-gray-200/50 p-6 shrink-0 flex flex-col justify-between">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight mb-2 bg-clip-text text-transparent bg-gradient-to-r from-apple-text to-apple-subtext">
            Volunteer Hub
          </h2>
          <div className="text-xs text-apple-subtext mb-8 border-b border-gray-100 pb-4 truncate font-medium">
            Logged in: <span className="text-apple-text font-bold block truncate mt-0.5">{user?.name || user?.email || 'Volunteer'}</span>
          </div>
          <nav className="space-y-2">
            <Link 
              to="/volunteer/scanner" 
              className={`block px-4 py-2.5 rounded-xl transition-all font-semibold ${
                location.pathname.includes('/scanner') 
                  ? 'bg-primary/10 text-primary' 
                  : 'text-apple-subtext hover:text-apple-text hover:bg-apple-hover'
              }`}
            >
              BIB Scanner
            </Link>
            <Link 
              to="/volunteer/registrations" 
              className={`block px-4 py-2.5 rounded-xl transition-all font-semibold ${
                location.pathname.includes('/registrations') 
                  ? 'bg-primary/10 text-primary' 
                  : 'text-apple-subtext hover:text-apple-text hover:bg-apple-hover'
              }`}
            >
              Registrations
            </Link>
            <Link 
              to="/volunteer/timing" 
              className={`block px-4 py-2.5 rounded-xl transition-all font-semibold ${
                location.pathname.includes('/timing') 
                  ? 'bg-primary/10 text-primary' 
                  : 'text-apple-subtext hover:text-apple-text hover:bg-apple-hover'
              }`}
            >
              Race Timing
            </Link>
            <Link 
              to="/volunteer/tasks" 
              className={`block px-4 py-2.5 rounded-xl transition-all font-semibold ${
                location.pathname.includes('/tasks') 
                  ? 'bg-primary/10 text-primary' 
                  : 'text-apple-subtext hover:text-apple-text hover:bg-apple-hover'
              }`}
            >
              My Tasks
            </Link>
          </nav>
        </div>
        
        <button 
          onClick={() => {
            useStore.getState().logout();
            window.location.href = '/login';
          }}
          className="w-full text-left px-4 py-3 rounded-xl text-red-500 hover:text-red-600 hover:bg-red-50 border-t border-gray-100 transition-all cursor-pointer text-sm font-bold"
        >
          Logout
        </button>
      </div>

      <div className="flex-1 overflow-y-auto relative">
        <div className="absolute top-0 right-1/4 w-[400px] h-[400px] bg-primary/5 rounded-full blur-[120px] pointer-events-none"></div>
        {children}
      </div>
    </div>
  );
}

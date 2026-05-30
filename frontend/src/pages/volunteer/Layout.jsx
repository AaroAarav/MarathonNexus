import { Link, useLocation } from 'react-router-dom';
import { useStore } from '../../store';

export default function Layout({ children }) {
  const location = useLocation();
  const user = useStore(state => state.user);

  return (
    <div className="min-h-screen bg-gray-100 flex">
      <div className="w-64 bg-dark text-white p-6 shrink-0">
        <h2 className="text-2xl font-bold mb-8">Volunteer</h2>
        <div className="text-sm text-gray-400 mb-6 border-b border-gray-700 pb-4">
          Logged in as: <span className="text-white block truncate">{user?.name}</span>
        </div>
        <nav className="space-y-4">
          <Link 
            to="/volunteer/scanner" 
            className={`block hover:text-gray-300 ${location.pathname.includes('/scanner') ? 'text-primary font-bold' : ''}`}
          >
            BIB Scanner
          </Link>
          <Link 
            to="/volunteer/tasks" 
            className={`block hover:text-gray-300 ${location.pathname.includes('/tasks') ? 'text-primary font-bold' : ''}`}
          >
            My Tasks
          </Link>
          <button 
            onClick={() => {
              useStore.getState().logout();
              window.location.href = '/login';
            }}
            className="block text-red-400 hover:text-red-300 w-full text-left pt-4 mt-4 border-t border-gray-700"
          >
            Logout
          </button>
        </nav>
      </div>

      <div className="flex-1 overflow-auto">
        {children}
      </div>
    </div>
  );
}

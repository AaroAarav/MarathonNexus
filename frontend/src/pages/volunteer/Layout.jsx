import { Link, useLocation } from 'react-router-dom';
import { useStore } from '../../store';
import AppSidebar from '../AppSidebar';

export default function Layout({ children }) {
  const { user } = useStore();



  return (
    <div className="app-shell">
      <AppSidebar role="volunteer" />
      <div className="page-content relative">
        {children}
      </div>
    </div>
  );
}

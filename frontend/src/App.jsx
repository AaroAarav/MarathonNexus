import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import LandingPage from './pages/LandingPage';
import Register from './pages/Register';
import Login from './pages/Login';
import StatusPage from './pages/StatusPage';
import CertificatePage from './pages/CertificatePage';
import OrganizerDashboard from './pages/organizer/Dashboard';
import OrganizerRegistrations from './pages/organizer/Registrations';
import OrganizerNotifications from './pages/organizer/Notifications';
import OrganizerTasks from './pages/organizer/Tasks';
import OrganizerVolunteers from './pages/organizer/Volunteers';
import Scanner from './pages/volunteer/Scanner';
import VolunteerTasks from './pages/volunteer/Tasks';
import Timing from './pages/volunteer/Timing';
import Pending from './pages/volunteer/Pending';
import { useStore } from './store';

const queryClient = new QueryClient();

const ProtectedRoute = ({ children, allowedRoles }) => {
  const user = useStore((state) => state.user);
  const location = useLocation();

  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" replace />;
  
  if (user.role === 'volunteer' && !user.is_approved && location.pathname !== '/volunteer/pending') {
    return <Navigate to="/volunteer/pending" replace />;
  }

  return <>{children}</>;
};

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          
          <Route path="/status" element={<ProtectedRoute allowedRoles={['participant']}><StatusPage /></ProtectedRoute>} />
          <Route path="/certificate" element={<ProtectedRoute allowedRoles={['participant']}><CertificatePage /></ProtectedRoute>} />
          
          <Route path="/organizer" element={<Navigate to="/organizer/dashboard" replace />} />
          <Route path="/organiser" element={<Navigate to="/organizer/dashboard" replace />} />
          <Route path="/organizer/dashboard" element={<ProtectedRoute allowedRoles={['organizer']}><OrganizerDashboard /></ProtectedRoute>} />
          <Route path="/organizer/registrations" element={<ProtectedRoute allowedRoles={['organizer']}><OrganizerRegistrations /></ProtectedRoute>} />
          <Route path="/organizer/notifications" element={<ProtectedRoute allowedRoles={['organizer']}><OrganizerNotifications /></ProtectedRoute>} />
          <Route path="/organizer/tasks" element={<ProtectedRoute allowedRoles={['organizer']}><OrganizerTasks /></ProtectedRoute>} />
          <Route path="/organizer/volunteers" element={<ProtectedRoute allowedRoles={['organizer']}><OrganizerVolunteers /></ProtectedRoute>} />
          
          <Route path="/volunteer" element={<Navigate to="/volunteer/tasks" replace />} />
          <Route path="/volunteer/pending" element={<ProtectedRoute allowedRoles={['volunteer', 'organizer']}><Pending /></ProtectedRoute>} />
          <Route path="/volunteer/scanner" element={<ProtectedRoute allowedRoles={['volunteer', 'organizer']}><Scanner /></ProtectedRoute>} />
          <Route path="/volunteer/tasks" element={<ProtectedRoute allowedRoles={['volunteer', 'organizer']}><VolunteerTasks /></ProtectedRoute>} />
          <Route path="/volunteer/registrations" element={<ProtectedRoute allowedRoles={['volunteer', 'organizer']}><OrganizerRegistrations /></ProtectedRoute>} />
          <Route path="/volunteer/timing" element={<ProtectedRoute allowedRoles={['volunteer', 'organizer']}><Timing /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;

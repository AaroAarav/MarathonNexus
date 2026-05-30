import { useState, useEffect } from 'react';
import { api } from '../../api';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const [stats, setStats] = useState({ registered: 0, approved: 0, confirmed: 0, bib_collected: 0, certified: 0 });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await api.get('/organizer/registrations');
        const counts = { registered: 0, approved: 0, confirmed: 0, bib_collected: 0, certified: 0 };
        res.data.forEach((r) => {
          if (counts[r.status] !== undefined) {
            counts[r.status]++;
          }
        });
        setStats(counts);
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();

    const ws = new WebSocket(`ws://localhost/api/v1/ws/dashboard`);
    ws.onmessage = (event) => {
      // Refresh the full stats when any registration updates
      fetchData();
    };

    return () => {
      ws.close();
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 flex">
      <div className="w-64 bg-dark text-white p-6">
        <h2 className="text-2xl font-bold mb-8">Organizer</h2>
        <nav className="space-y-4">
          <Link to="/organizer/dashboard" className="block text-primary">Dashboard</Link>
          <Link to="/organizer/registrations" className="block hover:text-gray-300">Registrations</Link>
          <Link to="/organizer/notifications" className="block hover:text-gray-300">Notifications</Link>
          <Link to="/organizer/tasks" className="block hover:text-gray-300">Tasks</Link>
          <Link to="/organizer/volunteers" className="block hover:text-gray-300">Volunteers</Link>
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
      
      <div className="flex-1 p-10">
        <h1 className="text-3xl font-bold mb-8">Overview</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 mb-12">
          {Object.entries(stats).map(([status, count]) => (
            <div key={status} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500 uppercase tracking-wider mb-2">{status.replace('_', ' ')}</p>
              <p className="text-4xl font-bold text-dark">{count}</p>
            </div>
          ))}
        </div>

        <div className="bg-white p-8 rounded-3xl shadow-sm max-w-xl border border-gray-100">
          <h3 className="text-2xl font-bold mb-4">Bulk Finish Time Entry</h3>
          <p className="text-gray-500 mb-6">Upload a CSV file containing `bib_number` and `finish_time` to bulk update statuses to Certified.</p>
          <input type="file" accept=".csv" onChange={async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const formData = new FormData();
            formData.append("file", file);
            try {
              const res = await api.post('/organizer/registrations/csv', formData, {
                headers: { "Content-Type": "multipart/form-data" }
              });
              alert(res.data.message);
              e.target.value = null;
            } catch (err) {
              alert(err.response?.data?.detail || "Upload failed");
            }
          }} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-blue-600 cursor-pointer" />
        </div>
      </div>
    </div>
  );
}

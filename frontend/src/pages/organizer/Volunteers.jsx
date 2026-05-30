import { useState, useEffect } from 'react';
import { api } from '../../api';
import { Link } from 'react-router-dom';
import { useStore } from '../../store';

export default function Volunteers() {
  const [volunteers, setVolunteers] = useState([]);
  const [taskInputs, setTaskInputs] = useState({});
  const [assigning, setAssigning] = useState({});
  const [success, setSuccess] = useState({});

  useEffect(() => {
    const fetchVolunteers = async () => {
      try {
        const res = await api.get('/organizer/volunteers');
        setVolunteers(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchVolunteers();
  }, []);

  const handleAssign = async (e, volunteerEmail, volunteerId) => {
    e.preventDefault();
    const input = taskInputs[volunteerId] || { title: '', category: 'Logistics' };
    if (!input.title) return;
    
    setAssigning({ ...assigning, [volunteerId]: true });
    setSuccess({ ...success, [volunteerId]: false });
    
    try {
      await api.post('/organizer/tasks', {
        title: input.title,
        category: input.category || 'Logistics',
        assignee: volunteerEmail
      });
      setTaskInputs({ ...taskInputs, [volunteerId]: { title: '', category: 'Logistics' } });
      setSuccess({ ...success, [volunteerId]: true });
      setTimeout(() => setSuccess(prev => ({ ...prev, [volunteerId]: false })), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setAssigning({ ...assigning, [volunteerId]: false });
    }
  };

  const updateInput = (id, field, value) => {
    setTaskInputs(prev => ({
      ...prev,
      [id]: { ...(prev[id] || { title: '', category: 'Logistics' }), [field]: value }
    }));
  };

  return (
    <div className="min-h-screen bg-gray-100 flex">
      <div className="w-64 bg-dark text-white p-6 shrink-0">
        <h2 className="text-2xl font-bold mb-8">Organizer</h2>
        <nav className="space-y-4">
          <Link to="/organizer/dashboard" className="block hover:text-gray-300">Dashboard</Link>
          <Link to="/organizer/registrations" className="block hover:text-gray-300">Registrations</Link>
          <Link to="/organizer/notifications" className="block hover:text-gray-300">Notifications</Link>
          <Link to="/organizer/tasks" className="block hover:text-gray-300">Tasks</Link>
          <Link to="/organizer/volunteers" className="block text-primary">Volunteers</Link>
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

      <div className="flex-1 p-10 overflow-auto">
        <h1 className="text-3xl font-bold mb-8">Available Volunteers</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {volunteers.map(v => (
            <div key={v.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col">
              <div className="flex flex-col items-center mb-6">
                <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xl font-bold mb-4">
                  {v.name.charAt(0)}
                </div>
                <h3 className="font-bold text-lg text-dark">{v.name}</h3>
                <p className="text-gray-500 text-sm mt-1">{v.email}</p>
                <p className="text-gray-400 text-sm mt-1">{v.phone}</p>
              </div>
              
              <div className="mt-auto border-t border-gray-100 pt-4">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Quick Assign</h4>
                <form onSubmit={(e) => handleAssign(e, v.email, v.id)} className="space-y-3">
                  <input 
                    type="text" 
                    placeholder="Task title..." 
                    className="w-full text-sm p-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                    value={taskInputs[v.id]?.title || ''}
                    onChange={(e) => updateInput(v.id, 'title', e.target.value)}
                  />
                  <div className="flex gap-2">
                    <select 
                      className="text-sm p-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary bg-white flex-1"
                      value={taskInputs[v.id]?.category || 'Logistics'}
                      onChange={(e) => updateInput(v.id, 'category', e.target.value)}
                    >
                      <option value="Logistics">Logistics</option>
                      <option value="Sponsors">Sponsors</option>
                      <option value="T-Shirt">T-Shirt</option>
                      <option value="BIB">BIB</option>
                      <option value="Volunteers">Volunteers</option>
                    </select>
                    <button 
                      disabled={assigning[v.id]} 
                      className="bg-primary text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-600 transition text-sm disabled:opacity-50"
                    >
                      {assigning[v.id] ? '...' : 'Assign'}
                    </button>
                  </div>
                  {success[v.id] && <div className="text-xs text-green-600 font-medium text-center">Task assigned!</div>}
                </form>
              </div>
            </div>
          ))}
          
          {volunteers.length === 0 && (
            <div className="col-span-full text-center text-gray-500 py-10 bg-white rounded-2xl">
              No volunteers registered yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { api } from '../../api';
import { Link } from 'react-router-dom';
import { useStore } from '../../store';
import { motion } from 'framer-motion';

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
    <div className="min-h-screen bg-apple-bg text-apple-text flex">
      {/* Sidebar - Sleek White Glassmorphic */}
      <div className="w-64 bg-white/80 backdrop-blur-xl border-r border-gray-200/50 p-6 shrink-0 flex flex-col justify-between">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight mb-8 bg-clip-text text-transparent bg-gradient-to-r from-apple-text to-apple-subtext">
            Nexus Organizer
          </h2>
          <nav className="space-y-2">
            <Link to="/organizer/dashboard" className="block px-4 py-2.5 rounded-xl text-apple-subtext hover:text-apple-text hover:bg-apple-hover transition-all font-medium">
              Dashboard
            </Link>
            <Link to="/organizer/registrations" className="block px-4 py-2.5 rounded-xl text-apple-subtext hover:text-apple-text hover:bg-apple-hover transition-all font-medium">
              Registrations
            </Link>
            <Link to="/volunteer/timing" className="block px-4 py-2.5 rounded-xl text-apple-subtext hover:text-apple-text hover:bg-apple-hover transition-all font-medium">
              Race Timing
            </Link>
            <Link to="/organizer/notifications" className="block px-4 py-2.5 rounded-xl text-apple-subtext hover:text-apple-text hover:bg-apple-hover transition-all font-medium">
              Notifications
            </Link>
            <Link to="/organizer/tasks" className="block px-4 py-2.5 rounded-xl text-apple-subtext hover:text-apple-text hover:bg-apple-hover transition-all font-medium">
              Tasks
            </Link>
            <Link to="/organizer/volunteers" className="block px-4 py-2.5 rounded-xl bg-primary/10 text-primary font-semibold transition-all">
              Volunteers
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

      <div className="flex-1 p-10 overflow-y-auto relative">
        <div className="absolute top-0 right-1/4 w-[400px] h-[400px] bg-primary/5 rounded-full blur-[120px] pointer-events-none"></div>

        <h1 className="text-3xl font-extrabold tracking-tight mb-8 bg-clip-text text-transparent bg-gradient-to-b from-[#1D1D1F] to-[#515154]">
          Available Volunteers
        </h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {volunteers.map(v => (
            <motion.div 
              key={v.id} 
              whileHover={{ scale: 1.02, y: -2, boxShadow: "0px 8px 24px rgba(0, 0, 0, 0.05)" }}
              className="bg-white p-6 rounded-3xl border border-gray-200/40 shadow-apple-sm flex flex-col transition-all duration-350"
            >
              <div className="flex flex-col items-center mb-6">
                <div className="w-16 h-16 bg-primary/5 border border-primary/10 text-primary rounded-full flex items-center justify-center text-2xl font-bold mb-4 shadow-sm">
                  {v.name.charAt(0)}
                </div>
                <h3 className="font-bold text-base text-apple-text">{v.name}</h3>
                <p className="text-apple-subtext text-xs mt-1">{v.email}</p>
                <p className="text-apple-subtext text-xs mt-1">{v.phone}</p>
              </div>
              
              <div className="mt-auto border-t border-gray-100 pt-4">
                <h4 className="text-[10px] font-bold text-apple-subtext uppercase tracking-widest mb-3">Quick Assign Task</h4>
                <form onSubmit={(e) => handleAssign(e, v.email, v.id)} className="space-y-3">
                  <input 
                    type="text" 
                    placeholder="Task title..." 
                    className="w-full text-xs p-3 rounded-xl border border-transparent focus:border-primary/50 focus:bg-white focus:outline-none bg-[#F5F5F7] text-apple-text transition-all shadow-sm"
                    value={taskInputs[v.id]?.title || ''}
                    onChange={(e) => updateInput(v.id, 'title', e.target.value)}
                  />
                  <div className="flex gap-2">
                    <select 
                      className="text-xs p-3 rounded-xl border border-transparent focus:border-primary/50 focus:bg-white focus:outline-none bg-[#F5F5F7] text-apple-text cursor-pointer flex-1 transition-all shadow-sm"
                      value={taskInputs[v.id]?.category || 'Logistics'}
                      onChange={(e) => updateInput(v.id, 'category', e.target.value)}
                    >
                      <option value="Logistics">Logistics</option>
                      <option value="Sponsors">Sponsors</option>
                      <option value="T-Shirt">T-Shirt</option>
                      <option value="BIB">BIB</option>
                      <option value="Volunteers">Volunteers</option>
                    </select>
                    <motion.button 
                      whileTap={{ scale: 0.96 }}
                      disabled={assigning[v.id]} 
                      className="bg-primary text-white font-bold py-2.5 px-4 rounded-xl hover:bg-[#6E6CD9] transition-all text-xs disabled:opacity-50 cursor-pointer shadow-apple-glow"
                    >
                      {assigning[v.id] ? '...' : 'Assign'}
                    </motion.button>
                  </div>
                  {success[v.id] && <div className="text-xs text-secondary font-bold text-center mt-2">Task assigned!</div>}
                </form>
              </div>
            </motion.div>
          ))}
          
          {volunteers.length === 0 && (
            <div className="col-span-full text-center text-apple-subtext py-12 bg-white border border-gray-200/40 rounded-3xl shadow-apple-sm">
              No volunteers registered yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

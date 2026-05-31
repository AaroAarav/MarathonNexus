import { useState } from 'react';
import { api } from '../../api';
import { Link } from 'react-router-dom';
import { useStore } from '../../store';
import { motion } from 'framer-motion';

export default function Notifications() {
  const [form, setForm] = useState({
    subject: '',
    message: '',
    channel: 'email',
    audience_status: ''
  });
  const [loading, setLoading] = useState(false);

  const handleBroadcast = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { ...form };
      if (payload.audience_status === '') delete payload.audience_status;
      
      const res = await api.post('/organizer/broadcast', payload);
      alert(res.data.message);
      setForm({ subject: '', message: '', channel: 'email', audience_status: '' });
    } catch (err) {
      alert(err.response?.data?.detail || "Broadcast failed");
    } finally {
      setLoading(false);
    }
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
            <Link to="/organizer/notifications" className="block px-4 py-2.5 rounded-xl bg-primary/10 text-primary font-semibold transition-all">
              Notifications
            </Link>
            <Link to="/organizer/tasks" className="block px-4 py-2.5 rounded-xl text-apple-subtext hover:text-apple-text hover:bg-apple-hover transition-all font-medium">
              Tasks
            </Link>
            <Link to="/organizer/volunteers" className="block px-4 py-2.5 rounded-xl text-apple-subtext hover:text-apple-text hover:bg-apple-hover transition-all font-medium">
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
          Broadcast Composer
        </h1>
        
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
          className="bg-white p-8 rounded-3xl max-w-2xl shadow-apple-md border border-gray-100"
        >
          <form onSubmit={handleBroadcast} className="space-y-6">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-apple-subtext mb-2">Channel</label>
                <select 
                  className="w-full bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-primary/50 focus:outline-none p-3.5 rounded-xl text-apple-text text-sm cursor-pointer transition-all shadow-sm"
                  value={form.channel}
                  onChange={(e) => setForm({...form, channel: e.target.value})}
                >
                  <option value="email">Email</option>
                  <option value="sms">SMS</option>
                </select>
              </div>
              
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-apple-subtext mb-2">Audience Filter</label>
                <select 
                  className="w-full bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-primary/50 focus:outline-none p-3.5 rounded-xl text-apple-text text-sm cursor-pointer transition-all shadow-sm"
                  value={form.audience_status}
                  onChange={(e) => setForm({...form, audience_status: e.target.value})}
                >
                  <option value="">All Participants</option>
                  <option value="registered">Registered</option>
                  <option value="approved">Approved & BIB Assigned</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="bib_collected">BIB Collected</option>
                  <option value="certified">Certified</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-apple-subtext mb-2">Subject</label>
              <input 
                type="text" 
                required
                className="w-full bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-primary/50 focus:outline-none p-3.5 rounded-xl text-apple-text text-sm transition-all shadow-sm"
                value={form.subject}
                onChange={(e) => setForm({...form, subject: e.target.value})}
                placeholder="Message Subject..."
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-apple-subtext mb-2">Message Body</label>
              <textarea 
                required
                rows="6"
                className="w-full bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-primary/50 focus:outline-none p-3.5 rounded-xl text-apple-text text-sm transition-all resize-none shadow-sm"
                value={form.message}
                onChange={(e) => setForm({...form, message: e.target.value})}
                placeholder="Type your message here..."
              ></textarea>
            </div>

            <motion.button 
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.97, y: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 17 }}
              type="submit" 
              disabled={loading}
              className="w-full bg-primary hover:bg-[#6E6CD9] text-white py-4 rounded-2xl font-semibold transition-all shadow-apple-glow cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Send Broadcast'}
            </motion.button>
            
          </form>
        </motion.div>
      </div>
    </div>
  );
}

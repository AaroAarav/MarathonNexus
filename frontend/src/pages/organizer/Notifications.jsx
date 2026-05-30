import { useState } from 'react';
import { api } from '../../api';
import { Link } from 'react-router-dom';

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
    <div className="min-h-screen bg-gray-100 flex">
      <div className="w-64 bg-dark text-white p-6 shrink-0">
        <h2 className="text-2xl font-bold mb-8">Organizer</h2>
        <nav className="space-y-4">
          <Link to="/organizer/dashboard" className="block hover:text-gray-300">Dashboard</Link>
          <Link to="/organizer/registrations" className="block hover:text-gray-300">Registrations</Link>
          <Link to="/organizer/notifications" className="block text-primary">Notifications</Link>
          <Link to="/organizer/tasks" className="block hover:text-gray-300">Tasks</Link>
          <Link to="/organizer/volunteers" className="block hover:text-gray-300">Volunteers</Link>
        </nav>
      </div>

      <div className="flex-1 p-10">
        <h1 className="text-3xl font-bold mb-8">Broadcast Composer</h1>
        
        <div className="bg-white p-8 rounded-3xl shadow-sm max-w-2xl border border-gray-100">
          <form onSubmit={handleBroadcast} className="space-y-6">
            
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Channel</label>
                <select 
                  className="w-full px-4 py-3 rounded-xl border bg-white focus:ring-2 focus:ring-primary"
                  value={form.channel}
                  onChange={(e) => setForm({...form, channel: e.target.value})}
                >
                  <option value="email">Email</option>
                  <option value="sms">SMS</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Audience Filter</label>
                <select 
                  className="w-full px-4 py-3 rounded-xl border bg-white focus:ring-2 focus:ring-primary"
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
              <label className="block text-sm font-bold text-gray-700 mb-2">Subject</label>
              <input 
                type="text" 
                required
                className="w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary"
                value={form.subject}
                onChange={(e) => setForm({...form, subject: e.target.value})}
                placeholder="Message Subject..."
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Message Body</label>
              <textarea 
                required
                rows="6"
                className="w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary resize-none"
                value={form.message}
                onChange={(e) => setForm({...form, message: e.target.value})}
                placeholder="Type your message here..."
              ></textarea>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className={`w-full py-4 rounded-xl font-bold transition ${loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-primary hover:bg-blue-600 text-white shadow-lg shadow-primary/30'}`}
            >
              {loading ? 'Sending...' : 'Send Broadcast'}
            </button>
            
          </form>
        </div>
      </div>
    </div>
  );
}

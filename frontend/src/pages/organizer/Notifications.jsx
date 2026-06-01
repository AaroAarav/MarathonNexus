import { useState } from 'react';
import { api } from '../../api';
import { motion } from 'framer-motion';
import AppSidebar from '../AppSidebar';

export default function Notifications() {
  const [form, setForm] = useState({ subject: '', message: '', channel: 'email', audience_status: '' });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(null);

  const handleBroadcast = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSent(null);
    try {
      const payload = { ...form };
      if (!payload.audience_status) delete payload.audience_status;
      const res = await api.post('/organizer/broadcast', payload);
      setSent(res.data.message);
      setForm({ subject: '', message: '', channel: 'email', audience_status: '' });
    } catch (err) {
      setSent(err.response?.data?.detail || 'Broadcast failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell">
      <AppSidebar role="organizer" />
      <div className="page-content">
        <div className="page-header">
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">Send targeted messages to participants.</p>
        </div>

        <div className="page-body">
          <div className="card-padded max-w-2xl">
            <form onSubmit={handleBroadcast} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Channel</label>
                  <select
                    className="form-select"
                    value={form.channel}
                    onChange={e => setForm({ ...form, channel: e.target.value })}
                  >
                    <option value="email">Email</option>
                    <option value="sms">SMS</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Audience</label>
                  <select
                    className="form-select"
                    value={form.audience_status}
                    onChange={e => setForm({ ...form, audience_status: e.target.value })}
                  >
                    <option value="">All participants</option>
                    <option value="registered">Registered</option>
                    <option value="approved">Approved</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="bib_collected">BIB Collected</option>
                    <option value="certified">Certified</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label">Subject</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="Message subject…"
                  value={form.subject}
                  onChange={e => setForm({ ...form, subject: e.target.value })}
                />
              </div>

              <div>
                <label className="form-label">Message body</label>
                <textarea
                  required
                  rows={5}
                  className="form-textarea"
                  placeholder="Type your message here…"
                  value={form.message}
                  onChange={e => setForm({ ...form, message: e.target.value })}
                />
              </div>

              {sent && (
                <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-sm">
                  {sent}
                </div>
              )}

              <button type="submit" disabled={loading} className="btn-primary py-2.5 w-full justify-center">
                {loading ? 'Sending…' : 'Send broadcast'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { useStore } from '../../store';
import { motion } from 'framer-motion';
import AppSidebar from '../AppSidebar';

function CountUp({ value }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const end = parseInt(value, 10);
    if (isNaN(end) || end <= 0) { setCount(0); return; }
    const duration = 600;
    const stepTime = Math.max(Math.floor(duration / end), 12);
    let start = 0;
    const timer = setInterval(() => {
      start += 1;
      setCount(start);
      if (start >= end) clearInterval(timer);
    }, stepTime);
    return () => clearInterval(timer);
  }, [value]);
  return <span>{count}</span>;
}

const STATUS_META = {
  registered:    { label: 'Registered',    color: 'text-blue-600',    bg: 'bg-blue-50',    bar: 'bg-blue-500' },
  approved:      { label: 'Approved',      color: 'text-amber-600',   bg: 'bg-amber-50',   bar: 'bg-amber-500' },
  confirmed:     { label: 'Confirmed',     color: 'text-violet-600',  bg: 'bg-violet-50',  bar: 'bg-violet-500' },
  bib_collected: { label: 'BIB Collected', color: 'text-orange-600',  bg: 'bg-orange-50',  bar: 'bg-orange-500' },
  certified:     { label: 'Certified',     color: 'text-emerald-600', bg: 'bg-emerald-50', bar: 'bg-emerald-500' },
};

export default function Dashboard() {
  const [stats, setStats] = useState({ registered: 0, approved: 0, confirmed: 0, bib_collected: 0, certified: 0 });
  const [leaderboard, setLeaderboard] = useState([]);
  const [distanceFilter, setDistanceFilter] = useState('');

  const fetchData = async () => {
    try {
      const res = await api.get('/organizer/registrations');
      const counts = { registered: 0, approved: 0, confirmed: 0, bib_collected: 0, certified: 0 };
      res.data.forEach(r => { if (counts[r.status] !== undefined) counts[r.status]++; });
      setStats(counts);
      
      const lbRes = await api.get(`/organizer/leaderboard${distanceFilter ? `?distance=${distanceFilter}` : ''}`);
      setLeaderboard(lbRes.data);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    fetchData();
    const token = useStore.getState().token;
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${protocol}://${window.location.host}/api/v1/ws/dashboard?token=${token}`);
    ws.onmessage = () => fetchData();
    return () => ws.close();
  }, [distanceFilter]);

  const total = Object.values(stats).reduce((a, b) => a + b, 0);

  return (
    <div className="app-shell">
      <AppSidebar role="organizer" />
      <div className="page-content">
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of all registrations and race activity.</p>
        </div>

        <div className="page-body">
          {/* Stats grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
            {Object.entries(stats).map(([status, count], i) => {
              const meta = STATUS_META[status] || {};
              return (
                <motion.div
                  key={status}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="stat-card"
                >
                  <div className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide ${meta.color} ${meta.bg} mb-3`}>
                    {meta.label}
                  </div>
                  <p className="text-3xl font-bold text-neutral-900">
                    <CountUp value={count} />
                  </p>
                  {total > 0 && (
                    <div className="mt-3 h-1 bg-neutral-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${meta.bar}`}
                        style={{ width: `${Math.round((count / total) * 100)}%`, transition: 'width 0.6s ease' }}
                      />
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Bulk CSV upload */}
          <div className="card-padded max-w-lg">
            <h3 className="text-sm font-semibold text-neutral-900 mb-1">Bulk Finish Time Entry</h3>
            <p className="text-xs text-neutral-500 mb-4 leading-relaxed">
              Upload a CSV with <code className="bg-neutral-100 px-1 rounded text-xs">bib_number</code> and <code className="bg-neutral-100 px-1 rounded text-xs">finish_time</code> columns to batch process certifications.
            </p>
            <label className="btn-primary text-xs cursor-pointer">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Upload CSV
              <input
                type="file"
                accept=".csv"
                onChange={async (e) => {
                  const file = e.target.files[0];
                  if (!file) return;
                  const formData = new FormData();
                  formData.append('file', file);
                  try {
                    const res = await api.post('/organizer/registrations/csv', formData, {
                      headers: { 'Content-Type': 'multipart/form-data' }
                    });
                    alert(res.data.message);
                    e.target.value = null;
                  } catch (err) {
                    alert(err.response?.data?.detail || 'Upload failed');
                  }
                }}
                className="hidden"
              />
            </label>
          </div>

          {/* Leaderboard Section */}
          <div className="card mt-8 overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-neutral-900">Finishers Leaderboard</h3>
                <p className="text-xs text-neutral-500 mt-0.5">Top finishers ranked by finish time.</p>
              </div>
              <div className="flex items-center gap-3">
                <select 
                  className="form-select text-xs py-1.5 min-w-[100px]"
                  value={distanceFilter}
                  onChange={(e) => setDistanceFilter(e.target.value)}
                >
                  <option value="">All Distances</option>
                  <option value="5k">5K</option>
                  <option value="10k">10K</option>
                  <option value="21k">Half Marathon (21K)</option>
                  <option value="42k">Full Marathon (42K)</option>
                </select>
                <a 
                  href={`/api/v1/organizer/leaderboard/export${distanceFilter ? `?distance=${distanceFilter}` : ''}`} 
                  target="_blank" 
                  rel="noreferrer"
                  className="btn-secondary text-xs py-1.5"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Export CSV
                </a>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table w-full">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50">
                    <th className="py-3 px-5 text-left text-[11px] font-semibold text-neutral-500 uppercase tracking-wider w-16">Rank</th>
                    <th className="py-3 px-5 text-left text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Runner</th>
                    <th className="py-3 px-5 text-left text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">BIB</th>
                    <th className="py-3 px-5 text-left text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Distance</th>
                    <th className="py-3 px-5 text-left text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Finish Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {leaderboard.length > 0 ? (
                    leaderboard.map((r, idx) => (
                      <tr key={r.id} className="hover:bg-neutral-50/50 transition-colors">
                        <td className="py-3 px-5">
                          <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                            idx === 0 ? 'bg-amber-100 text-amber-700' :
                            idx === 1 ? 'bg-neutral-200 text-neutral-700' :
                            idx === 2 ? 'bg-orange-100 text-orange-700' :
                            'bg-neutral-50 text-neutral-500'
                          }`}>
                            {idx + 1}
                          </span>
                        </td>
                        <td className="py-3 px-5">
                          <p className="text-sm font-medium text-neutral-900">{r.user_name}</p>
                          <p className="text-xs text-neutral-500">{r.user_email}</p>
                        </td>
                        <td className="py-3 px-5 font-mono font-bold text-brand-600">#{r.bib_number}</td>
                        <td className="py-3 px-5">
                          <span className="badge bg-neutral-100 text-neutral-600 border-neutral-200">{r.distance}</span>
                        </td>
                        <td className="py-3 px-5 font-mono font-bold text-emerald-600">{r.finish_time}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-sm text-neutral-400">
                        No finishers yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

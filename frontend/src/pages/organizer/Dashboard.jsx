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

  const fetchData = async () => {
    try {
      const res = await api.get('/organizer/registrations');
      const counts = { registered: 0, approved: 0, confirmed: 0, bib_collected: 0, certified: 0 };
      res.data.forEach(r => { if (counts[r.status] !== undefined) counts[r.status]++; });
      setStats(counts);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    fetchData();
    const token = useStore.getState().token;
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${protocol}://${window.location.host}/api/v1/ws/dashboard?token=${token}`);
    ws.onmessage = () => fetchData();
    return () => ws.close();
  }, []);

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
        </div>
      </div>
    </div>
  );
}

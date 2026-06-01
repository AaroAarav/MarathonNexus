import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Check, Download, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { useStore } from '../store';

const STAGES = ['registered', 'approved', 'confirmed', 'bib_collected', 'certified'];
const STAGE_NAMES = ['Registered', 'Approved', 'Confirmed', 'BIB Collected', 'Certified'];

export default function StatusPage() {
  const navigate = useNavigate();
  const [reg, setReg] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    try { const res = await api.get('/registrations/me'); setReg(res.data); }
    catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchStatus();
    let ws;
    if (reg?.id) {
      const token = useStore.getState().token;
      const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
      ws = new WebSocket(`${protocol}://${window.location.host}/api/v1/ws/status/${reg.id}?token=${token}`);
      ws.onmessage = () => fetchStatus();
    }
    return () => { if (ws) ws.close(); };
  }, [reg?.id]);

  const handleConfirm = async () => {
    try { await api.post('/registrations/me/confirm'); fetchStatus(); }
    catch (err) { console.error(err); }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-neutral-400">
          <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
          Loading your status…
        </div>
      </div>
    );
  }

  if (!reg) {
    return (
      <div className="min-h-screen bg-neutral-50 flex flex-col items-center justify-center gap-4">
        <p className="text-sm text-neutral-500">No active registration found.</p>
        <button onClick={() => navigate('/')} className="btn-secondary">Go Home</button>
      </div>
    );
  }

  const currentIdx = STAGES.indexOf(reg.status);

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Topbar */}
      <div className="bg-white border-b border-neutral-200 px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900 cursor-pointer transition-colors"
          >
            <ArrowLeft size={15} />
            Home
          </button>
          <span className="text-sm font-bold tracking-widest uppercase text-neutral-900">
            Marathon<span className="text-brand-600">Nexus</span>
          </span>
          <div className="w-16" /> {/* spacer */}
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-neutral-900">Your Race Journey</h1>
          <p className="text-sm text-neutral-500 mt-0.5">Track your registration progress in real time.</p>
        </div>

        {/* Progress tracker */}
        <div className="card p-6 mb-6">
          <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-6 md:gap-0">
            {/* Background line */}
            <div className="absolute top-5 left-0 w-full h-px bg-neutral-200 hidden md:block" />
            {/* Active line */}
            <motion.div
              initial={{ width: '0%' }}
              animate={{ width: `${(currentIdx / (STAGES.length - 1)) * 100}%` }}
              transition={{ type: 'spring', stiffness: 80, damping: 20 }}
              className="absolute top-5 left-0 h-px bg-brand-600 hidden md:block"
            />

            {STAGES.map((stage, idx) => {
              const done   = idx < currentIdx;
              const active = idx === currentIdx;
              return (
                <div key={stage} className="relative z-10 flex flex-col items-center gap-2 md:flex-1 first:items-start last:items-end">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-all ${
                    done   ? 'bg-brand-600 border-brand-600 text-white' :
                    active ? 'bg-white border-brand-600 text-brand-600 shadow-apple-glow' :
                             'bg-white border-neutral-200 text-neutral-400'
                  }`}>
                    {done ? <Check size={16} /> : idx + 1}
                  </div>
                  <p className={`text-[11px] font-semibold text-center leading-tight ${
                    active ? 'text-brand-600' : done ? 'text-neutral-700' : 'text-neutral-400'
                  }`}>
                    {STAGE_NAMES[idx]}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Details card */}
        <div className="card p-6">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4 pb-3 border-b border-neutral-100">
            Registration Details
          </h3>

          <div className="grid grid-cols-2 gap-4 mb-5">
            {[
              ['Distance', reg.distance?.toUpperCase()],
              ['T-Shirt', reg.tshirt_size],
            ].map(([l, v]) => (
              <div key={l} className="bg-neutral-50 rounded-lg p-3 border border-neutral-100">
                <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wide mb-0.5">{l}</p>
                <p className="text-sm font-semibold text-neutral-800">{v}</p>
              </div>
            ))}
          </div>

          {reg.bib_number && (
            <div className="bg-brand-50 border border-brand-200/60 rounded-xl p-5 mb-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold text-brand-500 uppercase tracking-wider mb-1">Your BIB Number</p>
                <p className="text-4xl font-bold font-mono text-brand-700">{reg.bib_number}</p>
                <p className="text-xs text-brand-400 mt-1">Present this at check-in</p>
              </div>
              <div className="bg-white p-2 rounded-lg border border-brand-200/40 shadow-sm">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${reg.bib_number}`}
                  alt="QR Code"
                  className="w-24 h-24 rounded"
                />
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleConfirm}
              disabled={reg.status !== 'approved'}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-lg text-center transition-all cursor-pointer ${
                reg.status === 'approved'
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
              }`}
            >
              Confirm Participation
            </button>
            <button
              onClick={() => window.open(`/api/v1/certificates/${reg.id}/download`, '_blank')}
              disabled={reg.status !== 'certified'}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
                reg.status === 'certified'
                  ? 'bg-brand-600 hover:bg-brand-700 text-white'
                  : 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
              }`}
            >
              <Download size={15} />
              Download Certificate
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

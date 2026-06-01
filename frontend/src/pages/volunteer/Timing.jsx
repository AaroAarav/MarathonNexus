import { useState, useEffect, useRef } from 'react';
import { api } from '../../api';
import { useStore } from '../../store';
import { motion, AnimatePresence } from 'framer-motion';
import AppSidebar from '../AppSidebar';

export default function Timing() {
  const [eventStatus, setEventStatus] = useState({ start_time: null, current_time: null, is_running: false });
  const [elapsedString, setElapsedString] = useState('00:00:00');
  const [bibInput, setBibInput] = useState('');
  const [recentFinishes, setRecentFinishes] = useState([]);
  const [message, setMessage] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const user = useStore(state => state.user);
  const bibInputRef = useRef(null);
  const intervalRef = useRef(null);

  const fetchEventStatus = async () => {
    try { const res = await api.get('/organizer/event/status'); setEventStatus(res.data); }
    catch (err) { console.error(err); }
  };

  const handleStartRace = async () => {
    try {
      const res = await api.post('/organizer/event/start');
      setEventStatus(res.data);
      setMessage({ type: 'success', text: 'Race timer started.' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to start race');
      setTimeout(() => setErrorMsg(null), 4000);
    }
  };

  const handleResetRace = async () => {
    if (!window.confirm('Stop and reset the race timer? This will wipe the start time.')) return;
    try {
      const res = await api.post('/organizer/event/reset');
      setEventStatus(res.data);
      setElapsedString('00:00:00');
      setMessage({ type: 'info', text: 'Race timer reset.' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to reset race');
      setTimeout(() => setErrorMsg(null), 4000);
    }
  };

  const handleRecordFinish = async (e) => {
    e.preventDefault();
    if (!bibInput.trim()) return;
    setErrorMsg(null);
    try {
      const res = await api.post('/organizer/registrations/finish-bib', { bib_number: bibInput.trim() });
      const finishRecord = {
        id: res.data.id, bib: res.data.bib_number, name: res.data.user_name,
        distance: res.data.distance, time: res.data.finish_time,
        timestamp: new Date().toLocaleTimeString()
      };
      setRecentFinishes(prev => [finishRecord, ...prev].slice(0, 15));
      setBibInput('');
      if (bibInputRef.current) bibInputRef.current.focus();
      setMessage({ type: 'success', text: `BIB #${finishRecord.bib} (${finishRecord.name}) recorded at ${finishRecord.time}` });
      setTimeout(() => setMessage(null), 4000);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to record finish');
      if (bibInputRef.current) bibInputRef.current.focus();
    }
  };

  useEffect(() => {
    fetchEventStatus();
    if (bibInputRef.current) bibInputRef.current.focus();
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (eventStatus.is_running && eventStatus.start_time) {
      const startMs = new Date(eventStatus.start_time).getTime();
      const serverOffset = new Date(eventStatus.current_time).getTime() - Date.now();
      const updateClock = () => {
        const diff = Date.now() + serverOffset - startMs;
        if (diff < 0) { setElapsedString('00:00:00'); return; }
        const totalSecs = Math.floor(diff / 1000);
        const hrs = Math.floor(totalSecs / 3600);
        const mins = Math.floor((totalSecs % 3600) / 60);
        const secs = totalSecs % 60;
        setElapsedString(`${hrs.toString().padStart(2,'0')}:${mins.toString().padStart(2,'0')}:${secs.toString().padStart(2,'0')}`);
      };
      updateClock();
      intervalRef.current = setInterval(updateClock, 1000);
    } else { setElapsedString('00:00:00'); }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [eventStatus]);

  const role = user?.role === 'volunteer' ? 'volunteer' : 'organizer';

  return (
    <div className="app-shell">
      <AppSidebar role={role} />
      <div className="page-content flex flex-col">
        <div className="page-header">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="page-title">Race Timing</h1>
              <p className="page-subtitle">Control the race clock and record finish times.</p>
            </div>
            <button
              onClick={fetchEventStatus}
              className="btn-secondary text-xs py-1.5"
              title="Refresh"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89H17" />
              </svg>
              Refresh
            </button>
          </div>
        </div>

        <div className="page-body flex-1 flex flex-col gap-6">
          {/* Banners */}
          <AnimatePresence mode="wait">
            {message && (
              <motion.div
                initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className={`px-4 py-3 rounded-lg text-sm font-medium border ${
                  message.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-blue-50 text-blue-700 border-blue-200'
                }`}
              >
                {message.text}
              </motion.div>
            )}
            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="px-4 py-3 rounded-lg text-sm font-medium border bg-red-50 text-red-700 border-red-200"
              >
                {errorMsg}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Top row: stopwatch + timestamp */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="card-padded md:col-span-2 flex flex-col justify-between">
              <div>
                <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-widest mb-2">Stopwatch</p>
                <div className="text-5xl font-bold font-mono tracking-widest text-neutral-900 py-1">
                  {elapsedString}
                </div>
              </div>
              <div className="flex items-center gap-4 mt-5 pt-4 border-t border-neutral-100">
                {!eventStatus.is_running ? (
                  <button onClick={handleStartRace} className="btn-success text-xs py-2.5 px-6">
                    Start race
                  </button>
                ) : (
                  <button onClick={handleResetRace} className="btn-danger text-xs py-2.5 px-6">
                    Reset timer
                  </button>
                )}
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${eventStatus.is_running ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-300'}`} />
                  <span className="text-xs text-neutral-500 font-medium">
                    {eventStatus.is_running ? 'Race in progress' : 'Race stopped'}
                  </span>
                </div>
              </div>
            </div>

            <div className="card-padded">
              <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-widest mb-2">Start timestamp</p>
              {eventStatus.start_time ? (
                <>
                  <p className="text-sm font-bold text-neutral-900">{new Date(eventStatus.start_time).toLocaleTimeString()}</p>
                  <p className="text-xs text-neutral-400 font-mono mt-0.5">{new Date(eventStatus.start_time).toDateString()}</p>
                </>
              ) : (
                <p className="text-sm text-neutral-400 italic">Not started yet.</p>
              )}
              <p className="text-xs text-neutral-400 leading-relaxed mt-4 pt-3 border-t border-neutral-100">
                Finish times are calculated relative to this start time.
              </p>
            </div>
          </div>

          {/* Bottom row: BIB entry + recent finishes */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1">
            <div className="card-padded">
              <h3 className="text-sm font-semibold text-neutral-900 mb-4">Record finish</h3>
              <form onSubmit={handleRecordFinish} className="space-y-3">
                <div>
                  <label className="form-label">BIB number</label>
                  <input
                    ref={bibInputRef}
                    type="text"
                    placeholder="e.g. 1024"
                    disabled={!eventStatus.is_running}
                    className="form-input text-xl font-bold"
                    value={bibInput}
                    onChange={e => setBibInput(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  disabled={!eventStatus.is_running || !bibInput.trim()}
                  className="btn-primary w-full justify-center py-2.5 text-xs"
                >
                  Record finish time
                  <kbd className="bg-brand-700 text-brand-200 text-[9px] px-1.5 py-0.5 rounded font-mono">Enter</kbd>
                </button>
              </form>
              <p className="text-xs text-neutral-400 mt-4 leading-relaxed">
                Keep focus in the BIB field. Type each BIB and press Enter to log instantly.
              </p>
            </div>

            <div className="card md:col-span-2 flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-neutral-900">Recent finishes</h3>
                <span className="badge bg-neutral-100 text-neutral-600 border-neutral-200">{recentFinishes.length} recorded</span>
              </div>
              <div className="flex-1 overflow-y-auto">
                <table className="data-table">
                  <thead>
                    <tr className="border-b border-neutral-200">
                      <th className="py-3 px-5 text-left text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">BIB</th>
                      <th className="py-3 px-5 text-left text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Runner</th>
                      <th className="py-3 px-5 text-left text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Distance</th>
                      <th className="py-3 px-5 text-left text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Finish time</th>
                      <th className="py-3 px-5 text-left text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Logged at</th>
                    </tr>
                  </thead>
                  <tbody>
                    <AnimatePresence initial={false}>
                      {recentFinishes.map((runner, idx) => (
                        <motion.tr
                          key={`${runner.id}-${idx}`}
                          initial={{ opacity: 0, y: -8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50 transition-colors"
                        >
                          <td className="py-3.5 px-5 font-mono font-bold text-brand-600">#{runner.bib}</td>
                          <td className="py-3.5 px-5 font-medium text-neutral-800">{runner.name}</td>
                          <td className="py-3.5 px-5">
                            <span className="badge bg-neutral-100 text-neutral-600 border-neutral-200">{runner.distance}</span>
                          </td>
                          <td className="py-3.5 px-5 font-mono font-bold text-emerald-600">{runner.time}</td>
                          <td className="py-3.5 px-5 text-xs text-neutral-400 font-mono">{runner.timestamp}</td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                    {recentFinishes.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-16 text-center text-sm text-neutral-400">
                          No finishes recorded this session.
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
    </div>
  );
}

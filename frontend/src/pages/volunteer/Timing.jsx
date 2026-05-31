import { useState, useEffect, useRef } from 'react';
import { api } from '../../api';
import { Link } from 'react-router-dom';
import { useStore } from '../../store';
import { motion, AnimatePresence } from 'framer-motion';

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
    try {
      const res = await api.get('/organizer/event/status');
      setEventStatus(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleStartRace = async () => {
    try {
      const res = await api.post('/organizer/event/start');
      setEventStatus(res.data);
      setMessage({ type: 'success', text: 'Race timer started successfully!' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to start race');
      setTimeout(() => setErrorMsg(null), 4000);
    }
  };

  const handleResetRace = async () => {
    if (!window.confirm('Are you sure you want to stop and reset the race? This will wipe the start time!')) return;
    try {
      const res = await api.post('/organizer/event/reset');
      setEventStatus(res.data);
      setElapsedString('00:00:00');
      setMessage({ type: 'info', text: 'Race timer has been reset.' });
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
        id: res.data.id,
        bib: res.data.bib_number,
        name: res.data.user_name,
        distance: res.data.distance,
        time: res.data.finish_time,
        timestamp: new Date().toLocaleTimeString()
      };
      setRecentFinishes(prev => [finishRecord, ...prev].slice(0, 15));
      setBibInput('');
      
      // Auto refocus the input box
      if (bibInputRef.current) bibInputRef.current.focus();

      setMessage({ type: 'success', text: `BIB #${finishRecord.bib} (${finishRecord.name}) recorded finish at ${finishRecord.time}!` });
      setTimeout(() => setMessage(null), 4000);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to record runner finish');
      if (bibInputRef.current) bibInputRef.current.focus();
    }
  };

  // Poll event status on mount
  useEffect(() => {
    fetchEventStatus();
    // Auto focus the input field on load
    if (bibInputRef.current) bibInputRef.current.focus();

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  // Update Stopwatch Timer
  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    if (eventStatus.is_running && eventStatus.start_time) {
      const startMs = new Date(eventStatus.start_time).getTime();
      const serverOffset = new Date(eventStatus.current_time).getTime() - Date.now();

      const updateClock = () => {
        const diff = Date.now() + serverOffset - startMs;
        if (diff < 0) {
          setElapsedString('00:00:00');
          return;
        }

        const totalSecs = Math.floor(diff / 1000);
        const hrs = Math.floor(totalSecs / 3600);
        const mins = Math.floor((totalSecs % 3600) / 60);
        const secs = totalSecs % 60;

        setElapsedString(
          `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
        );
      };

      updateClock();
      intervalRef.current = setInterval(updateClock, 1000);
    } else {
      setElapsedString('00:00:00');
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [eventStatus]);

  return (
    <div className="min-h-screen bg-apple-bg text-apple-text flex">
      {/* Sidebar - Dynamically rendered based on User Role */}
      {user?.role === 'volunteer' ? (
        <div className="w-64 bg-white/80 backdrop-blur-xl border-r border-gray-200/50 p-6 shrink-0 flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight mb-2 bg-clip-text text-transparent bg-gradient-to-r from-apple-text to-apple-subtext">
              Volunteer Hub
            </h2>
            <div className="text-xs text-apple-subtext mb-8 border-b border-gray-100 pb-4 truncate font-medium">
              Logged in: <span className="text-apple-text font-bold block truncate mt-0.5">{user?.name || user?.email || 'Volunteer'}</span>
            </div>
            <nav className="space-y-2">
              <Link 
                to="/volunteer/scanner" 
                className="block px-4 py-2.5 rounded-xl text-apple-subtext hover:text-apple-text hover:bg-apple-hover transition-all font-semibold"
              >
                BIB Scanner
              </Link>
              <Link 
                to="/volunteer/registrations" 
                className="block px-4 py-2.5 rounded-xl text-apple-subtext hover:text-apple-text hover:bg-apple-hover transition-all font-semibold"
              >
                Registrations
              </Link>
              <Link 
                to="/volunteer/timing" 
                className="block px-4 py-2.5 rounded-xl bg-primary/10 text-primary font-semibold transition-all"
              >
                Race Timing
              </Link>
              <Link 
                to="/volunteer/tasks" 
                className="block px-4 py-2.5 rounded-xl text-apple-subtext hover:text-apple-text hover:bg-apple-hover transition-all font-semibold"
              >
                My Tasks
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
      ) : (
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
              <Link 
                to="/volunteer/timing" 
                className="block px-4 py-2.5 rounded-xl bg-primary/10 text-primary font-semibold transition-all"
              >
                Race Timing
              </Link>
              <Link to="/organizer/notifications" className="block px-4 py-2.5 rounded-xl text-apple-subtext hover:text-apple-text hover:bg-apple-hover transition-all font-medium">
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
      )}

      {/* Main Panel */}
      <div className="flex-1 p-10 overflow-y-auto relative flex flex-col">
        <div className="absolute top-0 right-1/4 w-[400px] h-[400px] bg-primary/5 rounded-full blur-[120px] pointer-events-none"></div>

        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-[#1D1D1F] to-[#515154]">
            Race Timing Control
          </h1>
          <button
            onClick={fetchEventStatus}
            className="p-2 bg-white border border-gray-200/60 rounded-full hover:bg-apple-hover transition-colors shadow-apple-sm cursor-pointer"
            title="Refresh Status"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-apple-subtext" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89H17" />
            </svg>
          </button>
        </div>

        {/* Info & Error Banner */}
        <AnimatePresence mode="wait">
          {message && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`p-4 mb-6 rounded-2xl border text-sm font-bold flex items-center gap-2 ${
                message.type === 'success' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-[#5856D6]/10 text-primary border-[#5856D6]/20'
              }`}
            >
              <span>{message.type === 'success' ? '✓' : 'ℹ'}</span>
              <span>{message.text}</span>
            </motion.div>
          )}
          {errorMsg && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 mb-6 rounded-2xl border bg-red-500/10 text-red-600 border-red-500/20 text-sm font-bold flex items-center gap-2"
            >
              <span>⚠</span>
              <span>{errorMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stopwatch & Setup Widget */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          {/* Glowing Stopwatch Card */}
          <div className="bg-white rounded-3xl p-6 shadow-apple-md border border-gray-100 flex flex-col justify-between md:col-span-2">
            <div>
              <span className="text-[10px] uppercase font-bold text-apple-subtext block tracking-wider mb-2">Race Stopwatch</span>
              <div className="text-5xl font-black font-mono tracking-widest bg-clip-text text-transparent bg-gradient-to-r from-apple-text via-primary to-apple-text py-2">
                {elapsedString}
              </div>
            </div>
            
            <div className="flex gap-4 mt-6">
              {!eventStatus.is_running ? (
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={handleStartRace}
                  className="bg-[#34C759] text-white px-6 py-3 rounded-2xl text-xs font-bold shadow-[0_0_15px_rgba(52,199,89,0.3)] hover:bg-[#2fb24e] transition-all cursor-pointer"
                >
                  START RACE
                </motion.button>
              ) : (
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={handleResetRace}
                  className="bg-red-500 text-white px-6 py-3 rounded-2xl text-xs font-bold shadow-[0_0_15px_rgba(239,68,68,0.3)] hover:bg-red-600 transition-all cursor-pointer"
                >
                  RESET STOPWATCH
                </motion.button>
              )}
              <span className="text-xs text-apple-subtext flex items-center gap-1.5 font-medium">
                <span className={`w-2.5 h-2.5 rounded-full ${eventStatus.is_running ? 'bg-[#34C759] animate-pulse' : 'bg-gray-400'}`}></span>
                {eventStatus.is_running ? 'Race In Progress' : 'Race Stopped'}
              </span>
            </div>
          </div>

          {/* Setup Card */}
          <div className="bg-white rounded-3xl p-6 shadow-apple-md border border-gray-100 flex flex-col justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold text-apple-subtext block tracking-wider mb-2">Start Timestamp</span>
              {eventStatus.start_time ? (
                <div>
                  <p className="text-sm font-bold text-apple-text">
                    {new Date(eventStatus.start_time).toLocaleTimeString()}
                  </p>
                  <p className="text-[10px] text-apple-subtext font-mono mt-0.5">
                    {new Date(eventStatus.start_time).toDateString()}
                  </p>
                </div>
              ) : (
                <p className="text-sm italic text-apple-subtext">Stopwatch not started yet.</p>
              )}
            </div>

            <div className="text-xs text-apple-subtext border-t border-gray-100 pt-4 mt-4">
              All timings will automatically calculate by subtracting this start timestamp from the finish input wall-clock.
            </div>
          </div>
        </div>

        {/* BIB Capture & List Panel */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 flex-1">
          {/* Keyboard capture box */}
          <div className="bg-white rounded-3xl p-6 shadow-apple-md border border-gray-100">
            <h3 className="font-extrabold text-sm text-apple-text mb-4 tracking-tight">Record Runner Finish</h3>
            
            <form onSubmit={handleRecordFinish} className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-apple-subtext block tracking-wider mb-1.5">BIB Number</label>
                <input
                  ref={bibInputRef}
                  type="text"
                  placeholder="e.g. 1024"
                  disabled={!eventStatus.is_running}
                  className="w-full px-4 py-3 rounded-2xl border border-gray-250 focus:border-primary/50 focus:outline-none bg-apple-bg text-apple-text font-black text-lg transition-all focus:ring-4 focus:ring-primary/5 disabled:opacity-50 disabled:cursor-not-allowed"
                  value={bibInput}
                  onChange={(e) => setBibInput(e.target.value)}
                />
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={!eventStatus.is_running || !bibInput.trim()}
                className="w-full bg-primary text-white py-3.5 rounded-2xl text-xs font-bold shadow-apple-glow hover:bg-[#6E6CD9] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
              >
                <span>Record Finish Time</span>
                <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded uppercase font-black text-white">Enter</span>
              </motion.button>
            </form>

            <div className="mt-6 text-[11px] text-apple-subtext leading-relaxed">
              💡 **Pro Tip**: Keep focus inside the BIB input field. As runners cross, type their BIB and press **Enter** to instantly log their net finish time.
            </div>
          </div>

          {/* List of recent finishes */}
          <div className="bg-white rounded-3xl p-6 shadow-apple-md border border-gray-100 md:col-span-2 flex flex-col">
            <h3 className="font-extrabold text-sm text-apple-text mb-4 tracking-tight flex items-center justify-between">
              <span>Recent Finishes</span>
              <span className="text-xs font-bold text-apple-subtext bg-[#F5F5F7] px-2.5 py-0.5 rounded-full border border-gray-200/50">
                {recentFinishes.length} Recorded
              </span>
            </h3>

            <div className="flex-1 overflow-y-auto min-h-[300px]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="pb-3 text-apple-subtext font-bold text-[9px] uppercase tracking-wider">BIB</th>
                    <th className="pb-3 text-apple-subtext font-bold text-[9px] uppercase tracking-wider">Runner Name</th>
                    <th className="pb-3 text-apple-subtext font-bold text-[9px] uppercase tracking-wider">Distance</th>
                    <th className="pb-3 text-apple-subtext font-bold text-[9px] uppercase tracking-wider">Net Duration</th>
                    <th className="pb-3 text-apple-subtext font-bold text-[9px] uppercase tracking-wider">Recorded At</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence initial={false}>
                    {recentFinishes.map((runner, idx) => (
                      <motion.tr
                        key={runner.id + '-' + idx}
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ type: "spring", stiffness: 300, damping: 25 }}
                        className="border-b border-gray-50 last:border-0 hover:bg-apple-hover/40 transition-colors"
                      >
                        <td className="py-3.5 text-sm font-mono font-bold text-primary">#{runner.bib}</td>
                        <td className="py-3.5 text-sm font-semibold text-apple-text">{runner.name}</td>
                        <td className="py-3.5 text-sm"><span className="text-[10px] font-extrabold uppercase bg-apple-bg px-2.5 py-0.5 rounded border border-gray-200/40">{runner.distance}</span></td>
                        <td className="py-3.5 text-sm font-mono font-black text-secondary">{runner.time}</td>
                        <td className="py-3.5 text-xs text-apple-subtext font-mono">{runner.timestamp}</td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                  
                  {recentFinishes.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-xs text-apple-subtext italic">
                        No runners have finished in this session yet.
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

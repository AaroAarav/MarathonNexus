import { useState, useEffect } from 'react';
import { api } from '../../api';
import { Link } from 'react-router-dom';
import { useStore } from '../../store';
import { motion } from 'framer-motion';

function CountUp({ value }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = parseInt(value, 10);
    if (isNaN(end) || end <= 0) {
      setCount(0);
      return;
    }
    if (start === end) {
      setCount(end);
      return;
    }
    
    const duration = 700;
    const stepTime = Math.max(Math.floor(duration / end), 12);
    
    const timer = setInterval(() => {
      start += 1;
      setCount(start);
      if (start >= end) {
        clearInterval(timer);
      }
    }, stepTime);

    return () => clearInterval(timer);
  }, [value]);

  return <span>{count}</span>;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05
    }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: { type: "spring", stiffness: 260, damping: 22 }
  }
};

export default function Dashboard() {
  const [stats, setStats] = useState({ registered: 0, approved: 0, confirmed: 0, bib_collected: 0, certified: 0 });

  const fetchData = async () => {
    try {
      const res = await api.get('/organizer/registrations');
      const counts = { registered: 0, approved: 0, confirmed: 0, bib_collected: 0, certified: 0 };
      res.data.forEach((r) => {
        if (counts[r.status] !== undefined) {
          counts[r.status]++;
        }
      });
      setStats(counts);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();

    const token = useStore.getState().token;
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${protocol}://${window.location.host}/api/v1/ws/dashboard?token=${token}`);
    ws.onmessage = (event) => {
      fetchData();
    };

    return () => {
      ws.close();
    };
  }, []);

  return (
    <div className="min-h-screen bg-apple-bg text-apple-text flex">
      {/* Sidebar - Sleek White Glassmorphic */}
      <div className="w-64 bg-white/80 backdrop-blur-xl border-r border-gray-200/50 p-6 shrink-0 flex flex-col justify-between">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight mb-8 bg-clip-text text-transparent bg-gradient-to-r from-apple-text to-apple-subtext">
            Nexus Organizer
          </h2>
          <nav className="space-y-2">
            <Link to="/organizer/dashboard" className="block px-4 py-2.5 rounded-xl bg-primary/10 text-primary font-semibold transition-all">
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
      
      {/* Content Space */}
      <div className="flex-1 p-10 overflow-y-auto relative">
        <div className="absolute top-0 right-1/4 w-[400px] h-[400px] bg-primary/5 rounded-full blur-[120px] pointer-events-none"></div>

        <h1 className="text-3xl font-extrabold tracking-tight mb-8 bg-clip-text text-transparent bg-gradient-to-b from-[#1D1D1F] to-[#515154]">
          Dashboard Overview
        </h1>
        
        {/* Bento Box Layout */}
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5 mb-10"
        >
          {Object.entries(stats).map(([status, count]) => (
            <motion.div 
              key={status} 
              variants={cardVariants}
              whileHover={{ scale: 1.02, y: -2, boxShadow: "0px 8px 24px rgba(0, 0, 0, 0.05)" }}
              className="bg-white p-6 rounded-3xl border border-gray-200/50 shadow-apple-sm flex flex-col justify-between min-h-[140px] transition-shadow duration-300"
            >
              <p className="text-[10px] font-bold text-apple-subtext uppercase tracking-widest">
                {status.replace('_', ' ')}
              </p>
              <p className="text-5xl font-black tracking-tight text-apple-text mt-4">
                <CountUp value={count} />
              </p>
            </motion.div>
          ))}
        </motion.div>

        {/* Bulk Action frosted card */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, type: "spring" }}
          className="bg-white/80 backdrop-blur-xl border border-gray-200/50 p-8 rounded-3xl max-w-xl shadow-apple-md"
        >
          <h3 className="text-lg font-bold mb-2 text-apple-text">Bulk Finish Time Entry</h3>
          <p className="text-sm text-apple-subtext mb-6 leading-relaxed">
            Upload a CSV containing `bib_number` and `finish_time` fields to batch process certifications and emit notifications.
          </p>
          
          <label className="inline-flex items-center px-6 py-3.5 rounded-2xl bg-primary hover:bg-[#6E6CD9] text-white text-sm font-semibold transition-all cursor-pointer shadow-apple-glow">
            <span>Select CSV File</span>
            <input 
              type="file" 
              accept=".csv" 
              onChange={async (e) => {
                const file = e.target.files[0];
                if (!file) return;
                const formData = new FormData();
                formData.append("file", file);
                try {
                  const res = await api.post('/organizer/registrations/csv', formData, {
                    headers: { "Content-Type": "multipart/form-data" }
                  });
                  alert(res.data.message);
                  e.target.value = null;
                } catch (err) {
                  alert(err.response?.data?.detail || "Upload failed");
                }
              }} 
              className="hidden" 
            />
          </label>
        </motion.div>
      </div>
    </div>
  );
}

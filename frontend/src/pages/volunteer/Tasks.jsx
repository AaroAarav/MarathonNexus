import { useState, useEffect } from 'react';
import { api } from '../../api';
import Layout from './Layout';
import { motion, AnimatePresence } from 'framer-motion';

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
  hidden: { opacity: 0, y: 12 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: { type: "spring", stiffness: 260, damping: 22 }
  }
};

export default function Tasks() {
  const [tasks, setTasks] = useState([]);

  const fetchTasks = async () => {
    try {
      const res = await api.get('/volunteer/tasks');
      setTasks(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleMarkComplete = async (taskId) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'Done' } : t));
    
    try {
      await api.patch(`/volunteer/tasks/${taskId}`, { status: 'Done' });
    } catch (err) {
      console.error(err);
      fetchTasks();
    }
  };

  const pendingTasks = tasks.filter(t => t.status !== 'Done');
  const completedTasks = tasks.filter(t => t.status === 'Done');

  return (
    <Layout>
      <div className="p-10 h-full flex flex-col">
        <h1 className="text-3xl font-extrabold tracking-tight mb-8 bg-clip-text text-transparent bg-gradient-to-b from-[#1D1D1F] to-[#515154]">
          My Assigned Tasks
        </h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 flex-1 min-h-[500px]">
          {/* To Do Column */}
          <div className="bg-[#E8E8ED]/40 border border-gray-200/40 rounded-3xl p-6 flex flex-col">
            <h3 className="font-bold text-sm text-apple-text mb-6 flex items-center justify-between">
              <span>To Do</span>
              <span className="text-xs font-bold text-apple-subtext bg-white px-2.5 py-0.5 rounded-full border border-gray-200/30">
                {pendingTasks.length}
              </span>
            </h3>
            
            <motion.div 
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="flex-1 overflow-y-auto space-y-4 pr-1"
            >
              <AnimatePresence mode="popLayout">
                {pendingTasks.map(task => (
                  <motion.div 
                    key={task.id} 
                    variants={cardVariants}
                    exit={{ opacity: 0, scale: 0.95 }}
                    whileHover={{ scale: 1.01, y: -1, boxShadow: "0px 8px 24px rgba(0, 0, 0, 0.05)" }}
                    className="bg-white p-5 rounded-2xl border border-gray-200/30 shadow-apple-sm transition-all"
                  >
                    <div className="text-[9px] font-bold text-primary mb-1.5 uppercase tracking-widest">{task.category}</div>
                    <h4 className="font-semibold text-sm text-apple-text mb-4">{task.title}</h4>
                    
                    <motion.button 
                      whileHover={{ scale: 1.02, y: -1 }}
                      whileTap={{ scale: 0.97, y: 0 }}
                      onClick={() => handleMarkComplete(task.id)}
                      className="w-full text-xs font-bold bg-secondary text-white py-3 rounded-2xl shadow-[0_0_10px_rgba(52,199,89,0.2)] hover:bg-[#2fb24e] transition-all cursor-pointer"
                    >
                      Mark as Completed
                    </motion.button>
                  </motion.div>
                ))}
              </AnimatePresence>
              
              {pendingTasks.length === 0 && (
                <div className="text-center text-apple-subtext text-xs py-10 bg-white border border-gray-200/40 rounded-2xl shadow-apple-sm">
                  You have no pending tasks! Great job.
                </div>
              )}
            </motion.div>
          </div>

          {/* Completed Column */}
          <div className="bg-[#E8E8ED]/40 border border-gray-200/40 rounded-3xl p-6 flex flex-col opacity-80">
            <h3 className="font-bold text-sm text-apple-text mb-6 flex items-center justify-between">
              <span>Completed</span>
              <span className="text-xs font-bold text-apple-subtext bg-white px-2.5 py-0.5 rounded-full border border-gray-200/30">
                {completedTasks.length}
              </span>
            </h3>
            
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {completedTasks.map(task => (
                <div 
                  key={task.id} 
                  className="bg-white p-5 rounded-2xl border border-gray-200/30 shadow-apple-sm opacity-70"
                >
                  <div className="text-[9px] font-bold text-apple-subtext mb-1.5 uppercase tracking-widest">{task.category}</div>
                  <h4 className="font-semibold text-sm text-apple-subtext mb-2 line-through">{task.title}</h4>
                  <div className="text-[10px] font-bold text-secondary flex items-center gap-1.5 mt-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                    ✓ Completed
                  </div>
                </div>
              ))}
              
              {completedTasks.length === 0 && (
                <div className="text-center text-xs text-apple-subtext py-10">
                  Completed tasks will appear here.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

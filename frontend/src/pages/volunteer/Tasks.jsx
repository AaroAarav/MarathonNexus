import { useState, useEffect } from 'react';
import { api } from '../../api';
import { useStore } from '../../store';
import Layout from './Layout';
import { motion, AnimatePresence } from 'framer-motion';

const CATEGORY_COLORS = {
  Logistics:  'text-blue-600 bg-blue-50 border-blue-200/60',
  'T-Shirt':  'text-violet-600 bg-violet-50 border-violet-200/60',
  BIB:        'text-orange-600 bg-orange-50 border-orange-200/60',
  Sponsors:   'text-amber-600 bg-amber-50 border-amber-200/60',
  Volunteers: 'text-emerald-600 bg-emerald-50 border-emerald-200/60',
};

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const user = useStore(state => state.user);

  const fetchTasks = async () => {
    try { const res = await api.get('/volunteer/tasks'); setTasks(res.data); }
    catch (err) { console.error(err); }
  };

  useEffect(() => { fetchTasks(); }, []);

  const handleMarkComplete = async (taskId) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'Done' } : t));
    try { await api.patch(`/volunteer/tasks/${taskId}`, { status: 'Done' }); }
    catch (err) { console.error(err); fetchTasks(); }
  };

  const pending   = tasks.filter(t => t.status !== 'Done');
  const completed = tasks.filter(t => t.status === 'Done');

  return (
    <Layout>
      <div className="page-header flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="page-title">My Tasks</h1>
          <p className="page-subtitle">{pending.length} pending · {completed.length} completed</p>
        </div>
        
        {user?.is_certified && (
          <a
            href={`http://localhost:8080/api/v1/certificates/volunteer/${user.id}/download`}
            target="_blank"
            rel="noreferrer"
            className="btn-primary py-2 px-4 flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500/20"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Download Certificate
          </a>
        )}
      </div>

      <div className="page-body">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Pending */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold text-neutral-600 uppercase tracking-wider">To Do</h2>
              <span className="text-xs font-bold text-neutral-400 bg-neutral-100 border border-neutral-200 px-2 py-0.5 rounded-full">
                {pending.length}
              </span>
            </div>
            <div className="space-y-2.5">
              <AnimatePresence mode="popLayout">
                {pending.map(task => (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    className="card-padded"
                  >
                    <div className={`badge mb-2.5 ${CATEGORY_COLORS[task.category] || 'bg-neutral-100 text-neutral-600 border-neutral-200'}`}>
                      {task.category}
                    </div>
                    <p className="text-sm font-medium text-neutral-800 mb-3 leading-snug">{task.title}</p>
                    <button
                      onClick={() => handleMarkComplete(task.id)}
                      className="btn-success text-xs py-1.5 w-full justify-center"
                    >
                      Mark complete
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
              {pending.length === 0 && (
                <div className="empty-state py-12 card border border-dashed border-neutral-200">
                  <svg className="w-8 h-8 text-neutral-300 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="empty-state-title">All caught up!</p>
                  <p className="empty-state-desc">No pending tasks assigned to you.</p>
                </div>
              )}
            </div>
          </div>

          {/* Completed */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold text-neutral-600 uppercase tracking-wider">Completed</h2>
              <span className="text-xs font-bold text-neutral-400 bg-neutral-100 border border-neutral-200 px-2 py-0.5 rounded-full">
                {completed.length}
              </span>
            </div>
            <div className="space-y-2.5">
              {completed.map(task => (
                <div key={task.id} className="card-padded opacity-60">
                  <div className={`badge mb-2.5 bg-neutral-100 text-neutral-500 border-neutral-200`}>
                    {task.category}
                  </div>
                  <p className="text-sm font-medium text-neutral-500 mb-2 line-through leading-snug">{task.title}</p>
                  <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    Completed
                  </div>
                </div>
              ))}
              {completed.length === 0 && (
                <div className="py-8 text-center text-xs text-neutral-400">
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

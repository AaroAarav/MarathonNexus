import { useState, useEffect } from 'react';
import { api } from '../../api';
import { motion } from 'framer-motion';
import AppSidebar from '../AppSidebar';

const COLUMNS = ['To Do', 'In Progress', 'Done'];

const COL_STYLE = {
  'To Do':       'bg-neutral-50',
  'In Progress': 'bg-blue-50/50',
  'Done':        'bg-emerald-50/50',
};

const CATEGORY_COLORS = {
  Logistics:  'text-blue-600 bg-blue-50 border-blue-200/60',
  'T-Shirt':  'text-violet-600 bg-violet-50 border-violet-200/60',
  BIB:        'text-orange-600 bg-orange-50 border-orange-200/60',
  Sponsors:   'text-amber-600 bg-amber-50 border-amber-200/60',
  Volunteers: 'text-emerald-600 bg-emerald-50 border-emerald-200/60',
};

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [newTask, setNewTask] = useState({ title: '', category: 'Logistics', assignee: '' });

  const fetchTasks = async () => {
    try { const res = await api.get('/organizer/tasks'); setTasks(res.data); }
    catch (err) { console.error(err); }
  };

  const fetchVolunteers = async () => {
    try {
      const res = await api.get('/organizer/volunteers');
      setVolunteers(res.data);
      if (res.data.length > 0) setNewTask(p => ({ ...p, assignee: res.data[0].email }));
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchTasks(); fetchVolunteers(); }, []);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTask.title) return;
    try {
      await api.post('/organizer/tasks', newTask);
      setNewTask({ title: '', category: 'Logistics', assignee: volunteers[0]?.email || '' });
      fetchTasks();
    } catch (err) { console.error(err); }
  };

  const handleDragStart = (e, taskId) => e.dataTransfer.setData('taskId', taskId);

  const handleDrop = async (e, targetStatus) => {
    const taskId = e.dataTransfer.getData('taskId');
    if (!taskId) return;
    setTasks(prev => prev.map(t => t.id === parseInt(taskId) ? { ...t, status: targetStatus } : t));
    try { await api.patch(`/organizer/tasks/${taskId}`, { status: targetStatus }); }
    catch (err) { console.error(err); fetchTasks(); }
  };

  return (
    <div className="app-shell">
      <AppSidebar role="organizer" />
      <div className="page-content">
        <div className="page-header">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h1 className="page-title">Task Board</h1>
              <p className="page-subtitle">Assign and track volunteer tasks.</p>
            </div>
            {/* Create task form */}
            <form onSubmit={handleCreateTask} className="flex flex-wrap gap-2">
              <input
                className="form-input py-2 text-xs w-44"
                placeholder="Task title…"
                value={newTask.title}
                onChange={e => setNewTask({ ...newTask, title: e.target.value })}
              />
              <select
                className="form-select py-2 text-xs w-32"
                value={newTask.category}
                onChange={e => setNewTask({ ...newTask, category: e.target.value })}
              >
                {['Logistics','T-Shirt','BIB','Sponsors','Volunteers'].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                className="form-select py-2 text-xs w-40"
                value={newTask.assignee}
                onChange={e => setNewTask({ ...newTask, assignee: e.target.value })}
              >
                <option value="">Unassigned</option>
                {volunteers.map(v => <option key={v.id} value={v.email}>{v.name}</option>)}
              </select>
              <button type="submit" className="btn-primary text-xs py-2">
                Add Task
              </button>
            </form>
          </div>
        </div>

        <div className="page-body flex-1 flex flex-col">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1 min-h-[500px]">
            {COLUMNS.map(col => (
              <div
                key={col}
                className={`kanban-col ${COL_STYLE[col]}`}
                onDrop={e => handleDrop(e, col)}
                onDragOver={e => e.preventDefault()}
              >
                <div className="kanban-col-header">
                  <span className="kanban-col-title">{col}</span>
                  <span className="kanban-count">{tasks.filter(t => t.status === col).length}</span>
                </div>
                <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
                  {tasks.filter(t => t.status === col).map(task => (
                    <motion.div
                      key={task.id}
                      draggable
                      onDragStart={e => handleDragStart(e, task.id)}
                      whileHover={{ y: -1, boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                      className="kanban-card"
                    >
                      <div className={`badge mb-2 ${CATEGORY_COLORS[task.category] || 'bg-neutral-100 text-neutral-600 border-neutral-200'}`}>
                        {task.category}
                      </div>
                      <p className="text-sm font-medium text-neutral-800 mb-2 leading-snug">{task.title}</p>
                      {task.assignee && (
                        <div className="flex items-center gap-1.5 pt-2 border-t border-neutral-100">
                          <div className="w-4 h-4 rounded-full bg-brand-100 text-brand-600 text-[9px] font-bold flex items-center justify-center">
                            {task.assignee[0]?.toUpperCase()}
                          </div>
                          <span className="text-[11px] text-neutral-500">{task.assignee.split('@')[0]}</span>
                        </div>
                      )}
                    </motion.div>
                  ))}
                  {tasks.filter(t => t.status === col).length === 0 && (
                    <div className="py-8 text-center text-xs text-neutral-400">
                      Drop tasks here
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

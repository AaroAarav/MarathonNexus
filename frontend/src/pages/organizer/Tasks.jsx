import { useState, useEffect } from 'react';
import { api } from '../../api';
import { Link } from 'react-router-dom';
import { useStore } from '../../store';
import { motion } from 'framer-motion';

const COLUMNS = ["To Do", "In Progress", "Done"];

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [newTask, setNewTask] = useState({ title: '', category: 'Logistics', assignee: '' });

  const fetchTasks = async () => {
    try {
      const res = await api.get('/organizer/tasks');
      setTasks(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchVolunteers = async () => {
    try {
      const res = await api.get('/organizer/volunteers');
      setVolunteers(res.data);
      if (res.data.length > 0) {
        setNewTask(prev => ({ ...prev, assignee: res.data[0].email }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchTasks();
    fetchVolunteers();
  }, []);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTask.title) return;
    try {
      await api.post('/organizer/tasks', newTask);
      setNewTask({ title: '', category: 'Logistics', assignee: volunteers.length > 0 ? volunteers[0].email : '' });
      fetchTasks();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDragStart = (e, taskId) => {
    e.dataTransfer.setData("taskId", taskId);
  };

  const handleDrop = async (e, targetStatus) => {
    const taskId = e.dataTransfer.getData("taskId");
    if (!taskId) return;
    
    setTasks(prev => prev.map(t => t.id === parseInt(taskId) ? { ...t, status: targetStatus } : t));
    
    try {
      await api.patch(`/organizer/tasks/${taskId}`, { status: targetStatus });
    } catch (err) {
      console.error(err);
      fetchTasks();
    }
  };

  const allowDrop = (e) => {
    e.preventDefault();
  };

  return (
    <div className="min-h-screen bg-apple-bg text-apple-text flex">
      {/* Sidebar - Sleek White Glassmorphic */}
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
            <Link to="/volunteer/timing" className="block px-4 py-2.5 rounded-xl text-apple-subtext hover:text-apple-text hover:bg-apple-hover transition-all font-medium">
              Race Timing
            </Link>
            <Link to="/organizer/notifications" className="block px-4 py-2.5 rounded-xl text-apple-subtext hover:text-apple-text hover:bg-apple-hover transition-all font-medium">
              Notifications
            </Link>
            <Link to="/organizer/tasks" className="block px-4 py-2.5 rounded-xl bg-primary/10 text-primary font-semibold transition-all">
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

      <div className="flex-1 p-10 overflow-y-auto flex flex-col relative">
        <div className="absolute top-0 right-1/4 w-[400px] h-[400px] bg-primary/5 rounded-full blur-[120px] pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-10">
          <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-[#1D1D1F] to-[#515154]">
            Task Board
          </h1>
          
          {/* Quick Create Task Form */}
          <form onSubmit={handleCreateTask} className="flex flex-wrap gap-3 w-full lg:w-auto">
            <input 
              className="px-4 py-2.5 rounded-full border border-gray-200/50 focus:border-primary/50 focus:outline-none bg-white text-apple-text text-xs min-w-[180px] transition-all shadow-apple-sm" 
              placeholder="New Task Title" 
              value={newTask.title} 
              onChange={e => setNewTask({...newTask, title: e.target.value})} 
            />
            <select 
              className="px-4 py-2.5 rounded-full border border-gray-200/50 focus:border-primary/50 focus:outline-none bg-white text-apple-text text-xs transition-all cursor-pointer shadow-apple-sm"
              value={newTask.category} 
              onChange={e => setNewTask({...newTask, category: e.target.value})}
            >
              <option value="Sponsors">Sponsors</option>
              <option value="T-Shirt">T-Shirt</option>
              <option value="BIB">BIB</option>
              <option value="Volunteers">Volunteers</option>
              <option value="Logistics">Logistics</option>
            </select>
            <select
              className="px-4 py-2.5 rounded-full border border-gray-200/50 focus:border-primary/50 focus:outline-none bg-white text-apple-text text-xs transition-all cursor-pointer shadow-apple-sm max-w-[200px]"
              value={newTask.assignee}
              onChange={e => setNewTask({...newTask, assignee: e.target.value})}
            >
              <option value="">Unassigned</option>
              {volunteers.map(v => (
                <option key={v.id} value={v.email}>{v.name}</option>
              ))}
            </select>
            <motion.button 
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.97, y: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 17 }}
              className="bg-primary text-white font-semibold py-2.5 px-6 rounded-full hover:bg-[#6E6CD9] shadow-apple-glow transition-all cursor-pointer text-xs"
            >
              Add Task
            </motion.button>
          </form>
        </div>

        {/* Kanban Board Grid */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-6 min-h-[500px]">
          {COLUMNS.map(column => (
            <div 
              key={column} 
              className="bg-[#E8E8ED]/40 border border-gray-200/40 rounded-3xl p-5 flex flex-col h-full"
              onDrop={(e) => handleDrop(e, column)}
              onDragOver={allowDrop}
            >
              <h3 className="font-bold text-sm text-apple-text mb-4 flex items-center justify-between">
                <span>{column}</span>
                <span className="text-xs font-bold text-apple-subtext bg-white px-2.5 py-0.5 rounded-full border border-gray-200/30">
                  {tasks.filter(t => t.status === column).length}
                </span>
              </h3>
              
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {tasks.filter(t => t.status === column).map(task => (
                  <motion.div 
                    key={task.id} 
                    draggable="true" 
                    onDragStart={(e) => handleDragStart(e, task.id)}
                    whileHover={{ scale: 1.02, y: -1, boxShadow: "0px 8px 24px rgba(0, 0, 0, 0.05)" }}
                    whileDrag={{ scale: 1.04, boxShadow: "0px 20px 50px rgba(0, 0, 0, 0.1)" }}
                    className="bg-white p-5 rounded-2xl border border-gray-200/30 shadow-apple-sm cursor-grab active:cursor-grabbing transition-all"
                  >
                    <div className="text-[9px] font-bold text-primary mb-1.5 uppercase tracking-widest">{task.category}</div>
                    <h4 className="font-semibold text-sm text-apple-text mb-3">{task.title}</h4>
                    {task.assignee && (
                      <div className="text-xs text-apple-subtext border-t border-gray-100 pt-2 flex items-center justify-between">
                        <span>Assignee:</span>
                        <span className="font-bold text-apple-text text-[11px]">{task.assignee.split('@')[0]}</span>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

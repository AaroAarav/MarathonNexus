import { useState, useEffect } from 'react';
import { api } from '../../api';
import { Link } from 'react-router-dom';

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
    
    // Optimistic UI update
    setTasks(prev => prev.map(t => t.id === parseInt(taskId) ? { ...t, status: targetStatus } : t));
    
    try {
      await api.patch(`/organizer/tasks/${taskId}`, { status: targetStatus });
    } catch (err) {
      console.error(err);
      fetchTasks(); // revert on fail
    }
  };

  const allowDrop = (e) => {
    e.preventDefault();
  };

  return (
    <div className="min-h-screen bg-gray-100 flex">
      <div className="w-64 bg-dark text-white p-6 shrink-0">
        <h2 className="text-2xl font-bold mb-8">Organizer</h2>
        <nav className="space-y-4">
          <Link to="/organizer/dashboard" className="block hover:text-gray-300">Dashboard</Link>
          <Link to="/organizer/registrations" className="block hover:text-gray-300">Registrations</Link>
          <Link to="/organizer/notifications" className="block hover:text-gray-300">Notifications</Link>
          <Link to="/organizer/tasks" className="block text-primary">Tasks</Link>
          <Link to="/organizer/volunteers" className="block hover:text-gray-300">Volunteers</Link>
        </nav>
      </div>

      <div className="flex-1 p-10 overflow-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Task Board</h1>
          
          <form onSubmit={handleCreateTask} className="flex gap-4">
            <input 
              className="px-4 py-2 rounded-xl border focus:outline-none focus:ring-2 focus:ring-primary" 
              placeholder="New Task Title" 
              value={newTask.title} 
              onChange={e => setNewTask({...newTask, title: e.target.value})} 
            />
            <select 
              className="px-4 py-2 rounded-xl border focus:outline-none focus:ring-2 focus:ring-primary bg-white"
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
              className="px-4 py-2 rounded-xl border focus:outline-none focus:ring-2 focus:ring-primary bg-white"
              value={newTask.assignee}
              onChange={e => setNewTask({...newTask, assignee: e.target.value})}
            >
              <option value="">Unassigned</option>
              {volunteers.map(v => (
                <option key={v.id} value={v.email}>{v.name} ({v.email})</option>
              ))}
            </select>
            <button className="bg-primary text-white font-bold py-2 px-6 rounded-xl hover:bg-blue-600 transition">
              Add Task
            </button>
          </form>
        </div>

        <div className="flex gap-6 h-[calc(100vh-160px)]">
          {COLUMNS.map(column => (
            <div 
              key={column} 
              className="flex-1 bg-gray-200/50 rounded-2xl p-4 flex flex-col"
              onDrop={(e) => handleDrop(e, column)}
              onDragOver={allowDrop}
            >
              <h3 className="font-bold text-gray-700 mb-4">{column} <span className="text-sm font-normal ml-2 text-gray-500">({tasks.filter(t => t.status === column).length})</span></h3>
              
              <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                {tasks.filter(t => t.status === column).map(task => (
                  <div 
                    key={task.id} 
                    draggable="true" 
                    onDragStart={(e) => handleDragStart(e, task.id)}
                    className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 cursor-grab active:cursor-grabbing hover:shadow-md transition"
                  >
                    <div className="text-xs font-bold text-primary mb-1 uppercase tracking-wider">{task.category}</div>
                    <h4 className="font-semibold text-dark mb-2">{task.title}</h4>
                    {task.assignee && <div className="text-sm text-gray-500">Assignee: <span className="font-medium text-gray-700">{task.assignee}</span></div>}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

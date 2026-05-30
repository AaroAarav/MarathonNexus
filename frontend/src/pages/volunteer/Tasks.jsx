import { useState, useEffect } from 'react';
import { api } from '../../api';
import Layout from './Layout';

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
    // Optimistic UI update
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'Done' } : t));
    
    try {
      await api.patch(`/volunteer/tasks/${taskId}`, { status: 'Done' });
    } catch (err) {
      console.error(err);
      fetchTasks(); // revert on fail
    }
  };

  const pendingTasks = tasks.filter(t => t.status !== 'Done');
  const completedTasks = tasks.filter(t => t.status === 'Done');

  return (
    <Layout>
      <div className="p-10 h-full flex flex-col">
        <h1 className="text-3xl font-bold mb-8">My Assigned Tasks</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 flex-1 min-h-[500px]">
          {/* To Do Column */}
          <div className="bg-gray-200/50 rounded-2xl p-6 flex flex-col">
            <h3 className="font-bold text-gray-700 mb-6 text-xl">To Do <span className="text-base font-normal ml-2 text-gray-500">({pendingTasks.length})</span></h3>
            
            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
              {pendingTasks.map(task => (
                <div key={task.id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition">
                  <div className="text-xs font-bold text-primary mb-1 uppercase tracking-wider">{task.category}</div>
                  <h4 className="font-semibold text-dark mb-2 text-lg">{task.title}</h4>
                  {task.deadline && <div className="text-sm text-gray-500 mt-2">Deadline: {task.deadline}</div>}
                  <button 
                    onClick={() => handleMarkComplete(task.id)}
                    className="mt-4 w-full text-sm font-bold bg-green-500 text-white py-3 rounded-xl hover:bg-green-600 transition shadow-sm"
                  >
                    Mark as Completed
                  </button>
                </div>
              ))}
              
              {pendingTasks.length === 0 && (
                <div className="text-center text-gray-500 mt-10 bg-white py-8 rounded-xl border border-gray-100">
                  You have no pending tasks! Great job.
                </div>
              )}
            </div>
          </div>

          {/* Completed Column */}
          <div className="bg-gray-200/50 rounded-2xl p-6 flex flex-col opacity-75">
            <h3 className="font-bold text-gray-700 mb-6 text-xl">Completed <span className="text-base font-normal ml-2 text-gray-500">({completedTasks.length})</span></h3>
            
            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
              {completedTasks.map(task => (
                <div key={task.id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 opacity-60">
                  <div className="text-xs font-bold text-gray-400 mb-1 uppercase tracking-wider">{task.category}</div>
                  <h4 className="font-semibold text-gray-500 mb-2 line-through">{task.title}</h4>
                  <div className="mt-2 text-xs font-bold text-green-500 flex items-center gap-1">
                    ✓ Completed
                  </div>
                </div>
              ))}
              
              {completedTasks.length === 0 && (
                <div className="text-center text-sm text-gray-400 mt-10">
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

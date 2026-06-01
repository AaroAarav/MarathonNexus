import { useState, useEffect } from 'react';
import { api } from '../../api';
import { motion } from 'framer-motion';
import AppSidebar from '../AppSidebar';

const CATEGORY_COLORS = {
  Logistics:  'text-blue-600 bg-blue-50 border-blue-200/60',
  'T-Shirt':  'text-violet-600 bg-violet-50 border-violet-200/60',
  BIB:        'text-orange-600 bg-orange-50 border-orange-200/60',
  Sponsors:   'text-amber-600 bg-amber-50 border-amber-200/60',
  Volunteers: 'text-emerald-600 bg-emerald-50 border-emerald-200/60',
};

export default function Volunteers() {
  const [volunteers, setVolunteers] = useState([]);
  const [taskInputs, setTaskInputs] = useState({});
  const [assigning, setAssigning] = useState({});
  const [success, setSuccess] = useState({});

    const fetchVolunteers = async () => {
      try { const res = await api.get('/organizer/volunteers'); setVolunteers(res.data); }
      catch (err) { console.error(err); }
    };

  useEffect(() => {
    fetchVolunteers();
  }, []);

  const handleCertify = async (id) => {
    try {
      await api.patch(`/organizer/volunteers/${id}/certify`);
      fetchVolunteers();
    } catch (err) { console.error(err); }
  };

  const handleAssign = async (e, volunteerEmail, volunteerId) => {
    e.preventDefault();
    const input = taskInputs[volunteerId] || { title: '', category: 'Logistics' };
    if (!input.title) return;
    setAssigning(p => ({ ...p, [volunteerId]: true }));
    setSuccess(p => ({ ...p, [volunteerId]: false }));
    try {
      await api.post('/organizer/tasks', {
        title: input.title,
        category: input.category || 'Logistics',
        assignee: volunteerEmail
      });
      setTaskInputs(p => ({ ...p, [volunteerId]: { title: '', category: 'Logistics' } }));
      setSuccess(p => ({ ...p, [volunteerId]: true }));
      setTimeout(() => setSuccess(p => ({ ...p, [volunteerId]: false })), 3000);
    } catch (err) { console.error(err); }
    finally { setAssigning(p => ({ ...p, [volunteerId]: false })); }
  };

  const updateInput = (id, field, value) => {
    setTaskInputs(p => ({ ...p, [id]: { ...(p[id] || { title: '', category: 'Logistics' }), [field]: value } }));
  };

  return (
    <div className="app-shell">
      <AppSidebar role="organizer" />
      <div className="page-content">
        <div className="page-header">
          <h1 className="page-title">Volunteers</h1>
          <p className="page-subtitle">{volunteers.length} registered volunteers</p>
        </div>

        <div className="page-body">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {volunteers.map(v => (
              <motion.div
                key={v.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="card-padded flex flex-col"
              >
                {/* Volunteer header */}
                <div className="flex items-center gap-3 mb-4 pb-4 border-b border-neutral-100 relative">
                  <div className="w-9 h-9 rounded-full bg-brand-50 text-brand-600 text-sm font-bold flex items-center justify-center border border-brand-100">
                    {v.name.charAt(0)}
                  </div>
                  <div className="min-w-0 pr-20">
                    <p className="text-sm font-semibold text-neutral-900 truncate flex items-center gap-2">
                      {v.name}
                      {v.is_certified && (
                        <span title="Certified Volunteer" className="text-emerald-500 bg-emerald-50 px-1.5 py-0.5 rounded text-[10px] tracking-wide border border-emerald-100">CERTIFIED</span>
                      )}
                    </p>
                    <p className="text-xs text-neutral-500 truncate">{v.email}</p>
                  </div>
                  
                  {!v.is_certified && (
                    <button 
                      onClick={() => handleCertify(v.id)}
                      className="absolute right-0 top-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded transition-colors"
                    >
                      CERTIFY
                    </button>
                  )}
                </div>

                {/* Quick assign form */}
                <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider mb-2">Assign Task</p>
                <form onSubmit={(e) => handleAssign(e, v.email, v.id)} className="space-y-2 mt-auto">
                  <input
                    type="text"
                    placeholder="Task title…"
                    className="form-input text-xs py-2"
                    value={taskInputs[v.id]?.title || ''}
                    onChange={(e) => updateInput(v.id, 'title', e.target.value)}
                  />
                  <div className="flex gap-2">
                    <select
                      className="form-select text-xs py-2 flex-1"
                      value={taskInputs[v.id]?.category || 'Logistics'}
                      onChange={(e) => updateInput(v.id, 'category', e.target.value)}
                    >
                      {['Logistics','Sponsors','T-Shirt','BIB','Volunteers'].map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <button
                      disabled={assigning[v.id]}
                      className="btn-primary text-xs py-2 px-4"
                    >
                      {assigning[v.id] ? '…' : 'Assign'}
                    </button>
                  </div>
                  {success[v.id] && (
                    <p className="text-xs text-emerald-600 font-medium text-center">Task assigned successfully.</p>
                  )}
                </form>
              </motion.div>
            ))}

            {volunteers.length === 0 && (
              <div className="col-span-full empty-state">
                <p className="empty-state-title">No volunteers yet</p>
                <p className="empty-state-desc">Volunteers will appear here once they register.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

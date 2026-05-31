import { useState, useEffect } from 'react';
import { api } from '../../api';
import { Link } from 'react-router-dom';
import { useStore } from '../../store';
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { motion, AnimatePresence } from 'framer-motion';

const columnHelper = createColumnHelper();

export default function Registrations() {
  const [data, setData] = useState([]);
  const [bibInput, setBibInput] = useState({});
  const [timeInput, setTimeInput] = useState({});
  const [filters, setFilters] = useState({
    status: '',
    distance: '',
    name: ''
  });

  const [selectedReg, setSelectedReg] = useState(null);
  const [statusHistory, setStatusHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const user = useStore(state => state.user);

  const fetchData = async () => {
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.distance) params.distance = filters.distance;
      if (filters.name) params.name = filters.name;

      const res = await api.get('/organizer/registrations', { params });
      setData(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchData();
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [filters]);

  const handleAssignBib = async (id, customBib = '') => {
    try {
      await api.patch(`/organizer/registrations/${id}/bib`, { bib_number: customBib });
      setBibInput(prev => ({ ...prev, [id]: '' }));
      fetchData();
      // If modal is open for this registration, reload history
      if (selectedReg && selectedReg.id === id) {
        // Refetch registration details to update status in modal
        const res = await api.get('/organizer/registrations');
        const updated = res.data.find(r => r.id === id);
        if (updated) setSelectedReg(updated);
        loadHistory(id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleApprove = async (id) => {
    try {
      await api.patch(`/organizer/registrations/${id}/approve`);
      fetchData();
      // If modal is open for this registration, reload history
      if (selectedReg && selectedReg.id === id) {
        const res = await api.get('/organizer/registrations');
        const updated = res.data.find(r => r.id === id);
        if (updated) setSelectedReg(updated);
        loadHistory(id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleEnterTime = async (id) => {
    if (!timeInput[id]) return;
    try {
      await api.patch(`/organizer/registrations/${id}/finish-time`, { finish_time: timeInput[id] });
      setTimeInput(prev => ({ ...prev, [id]: '' }));
      fetchData();
      if (selectedReg && selectedReg.id === id) {
        const res = await api.get('/organizer/registrations');
        const updated = res.data.find(r => r.id === id);
        if (updated) setSelectedReg(updated);
        loadHistory(id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadHistory = async (regId) => {
    setLoadingHistory(true);
    try {
      const res = await api.get(`/organizer/registrations/${regId}/history`);
      setStatusHistory(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const openProfile = (registration) => {
    setSelectedReg(registration);
    loadHistory(registration.id);
  };

  const columns = [
    columnHelper.accessor('id', { header: 'ID' }),
    columnHelper.accessor('user_name', { 
      header: 'Name',
      cell: props => {
        const row = props.row.original;
        return (
          <button 
            onClick={() => openProfile(row)}
            className="font-semibold text-primary hover:text-[#3e3bb5] text-left underline decoration-dotted transition-colors cursor-pointer"
          >
            {row.user_name || '-'}
          </button>
        );
      }
    }),
    columnHelper.accessor('user_email', { 
      header: 'Email',
      cell: info => <span className="text-apple-subtext text-xs">{info.getValue() || '-'}</span>
    }),
    columnHelper.accessor('distance', { 
      header: 'Distance',
      cell: info => <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-apple-bg text-apple-text border border-gray-200/50">{info.getValue()}</span>
    }),
    columnHelper.accessor('status', { 
      header: 'Status',
      cell: info => {
        const val = info.getValue();
        const colors = {
          registered: 'bg-[#5856D6]/5 text-primary border-[#5856D6]/20',
          approved: 'bg-[#FF9F0A]/5 text-[#FF9F0A] border-[#FF9F0A]/20',
          confirmed: 'bg-[#34C759]/5 text-secondary border-[#34C759]/20',
          bib_collected: 'bg-purple-500/5 text-purple-500 border-purple-500/20',
          certified: 'bg-emerald-500/5 text-secondary border-emerald-500/20',
        };
        return (
          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${colors[val] || 'bg-apple-bg text-apple-subtext border-apple-border'}`}>
            {val.replace('_', ' ')}
          </span>
        );
      }
    }),
    columnHelper.accessor('bib_number', { 
      header: 'BIB',
      cell: info => <span className="font-mono font-bold tracking-wider text-apple-text">{info.getValue() || '-'}</span>
    }),
    columnHelper.accessor('finish_time', { 
      header: 'Time',
      cell: info => <span className="font-mono text-apple-text">{info.getValue() || '-'}</span>
    }),
    columnHelper.display({
      id: 'actions',
      header: 'Actions',
      cell: props => {
        const row = props.row.original;
        return (
          <div className="flex items-center gap-3">
            {row.status === 'registered' && (
              <motion.button 
                whileTap={{ scale: 0.96 }}
                className="bg-primary text-white px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer hover:bg-[#6E6CD9] transition-all whitespace-nowrap"
                onClick={() => handleApprove(row.id)}
              >
                Approve
              </motion.button>
            )}
            {row.status === 'confirmed' && (
              <div className="flex items-center gap-2">
                <motion.button 
                  whileTap={{ scale: 0.96 }}
                  className="bg-[#34C759] text-white px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer shadow-[0_0_10px_rgba(52,199,89,0.2)] hover:bg-[#2fb24e] transition-all whitespace-nowrap"
                  onClick={() => handleAssignBib(row.id, "")}
                >
                  Auto-Assign BIB
                </motion.button>
                <div className="flex gap-1 items-center border border-apple-border/50 rounded-lg overflow-hidden bg-apple-bg">
                  <input 
                    className="bg-transparent px-2 py-1.5 w-16 text-xs text-apple-text focus:outline-none" 
                    placeholder="BIB..." 
                    value={bibInput[row.id] || ''}
                    onChange={e => setBibInput({...bibInput, [row.id]: e.target.value})}
                  />
                  <motion.button 
                    whileTap={{ scale: 0.96 }}
                    className="bg-primary text-white px-3 py-1.5 text-xs font-semibold cursor-pointer hover:bg-[#6E6CD9] transition-all whitespace-nowrap"
                    onClick={() => handleAssignBib(row.id, bibInput[row.id] || "")}
                  >
                    Assign
                  </motion.button>
                </div>
              </div>
            )}
            {row.status === 'bib_collected' && (
              <div className="flex gap-2">
                <input 
                  className="bg-apple-bg border border-apple-border/50 px-3 py-1.5 rounded-lg w-28 text-xs text-apple-text focus:outline-none focus:border-primary/50" 
                  placeholder="00:00:00" 
                  value={timeInput[row.id] || ''}
                  onChange={e => setTimeInput({...timeInput, [row.id]: e.target.value})}
                />
                <motion.button 
                  whileTap={{ scale: 0.96 }}
                  className="bg-secondary text-white px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer shadow-[0_0_10px_rgba(52,199,89,0.2)] hover:bg-[#2fb24e] transition-all"
                  onClick={() => handleEnterTime(row.id)}
                >Save Time</motion.button>
              </div>
            )}
          </div>
        );
      }
    }),
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const getStatusLabel = (status) => {
    const labels = {
      registered: 'Registered',
      approved: 'Approved & BIB Assigned',
      confirmed: 'Participation Confirmed',
      bib_collected: 'BIB Collected',
      certified: 'Certified Finish'
    };
    return labels[status] || status;
  };

  const getStatusColor = (status) => {
    const colors = {
      registered: 'text-primary bg-[#5856D6]/10 border-primary/20',
      approved: 'text-[#FF9F0A] bg-[#FF9F0A]/10 border-[#FF9F0A]/20',
      confirmed: 'text-secondary bg-[#34C759]/10 border-secondary/20',
      bib_collected: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
      certified: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
    };
    return colors[status] || 'text-apple-subtext bg-apple-bg border-apple-border';
  };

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
                className="block px-4 py-2.5 rounded-xl bg-primary/10 text-primary font-semibold transition-all"
              >
                Registrations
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
              <Link to="/organizer/registrations" className="block px-4 py-2.5 rounded-xl bg-primary/10 text-primary font-semibold transition-all">
                Registrations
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
      
      {/* Table Area */}
      <div className="flex-1 p-10 overflow-y-auto relative">
        <div className="absolute top-0 right-1/4 w-[400px] h-[400px] bg-primary/5 rounded-full blur-[120px] pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-10">
          <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-[#1D1D1F] to-[#515154]">
            Registrations
          </h1>
          
          {/* Filters bar */}
          <div className="flex flex-wrap gap-3 w-full lg:w-auto">
            <input 
              className="px-4 py-2.5 rounded-full border border-gray-200/50 focus:border-primary/50 focus:outline-none bg-white text-apple-text text-xs min-w-[200px] transition-all shadow-apple-sm" 
              placeholder="Search by name..." 
              value={filters.name} 
              onChange={e => setFilters({...filters, name: e.target.value})} 
            />
            <select 
              className="px-4 py-2.5 rounded-full border border-gray-200/50 focus:border-primary/50 focus:outline-none bg-white text-apple-text text-xs transition-all cursor-pointer shadow-apple-sm"
              value={filters.distance} 
              onChange={e => setFilters({...filters, distance: e.target.value})}
            >
              <option value="" className="bg-white">All Distances</option>
              <option value="5k" className="bg-white">5K</option>
              <option value="10k" className="bg-white">10K</option>
              <option value="21k" className="bg-white">Half Marathon</option>
              <option value="42k" className="bg-white">Full Marathon</option>
            </select>
            <select 
              className="px-4 py-2.5 rounded-full border border-gray-200/50 focus:border-primary/50 focus:outline-none bg-white text-apple-text text-xs transition-all cursor-pointer shadow-apple-sm"
              value={filters.status} 
              onChange={e => setFilters({...filters, status: e.target.value})}
            >
              <option value="" className="bg-white">All Statuses</option>
              <option value="registered" className="bg-white">Registered</option>
              <option value="approved" className="bg-white">Approved & BIB Assigned</option>
              <option value="confirmed" className="bg-white">Confirmed</option>
              <option value="bib_collected" className="bg-white">BIB Collected</option>
              <option value="certified" className="bg-white">Certified</option>
            </select>
          </div>
        </div>

        {/* Floating Table Card */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
          className="bg-white rounded-3xl p-6 shadow-apple-md border border-gray-100 overflow-x-auto"
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100">
                {table.getHeaderGroups().map(headerGroup => (
                  headerGroup.headers.map(header => (
                    <th key={header.id} className="pb-4 pt-2 px-3 text-apple-subtext font-bold text-[10px] uppercase tracking-wider">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))
                ))}
              </tr>
            </thead>
            <tbody>
              {table.getRowModel().rows.map(row => (
                <tr 
                  key={row.id} 
                  className="border-b border-gray-50 last:border-0 hover:bg-apple-hover/40 transition-colors"
                >
                  {row.getVisibleCells().map(cell => (
                    <td key={cell.id} className="py-4 px-3 text-sm">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      </div>

      {/* Glassmorphic Profile Details Modal with History Timeline */}
      <AnimatePresence>
        {selectedReg && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedReg(null)}
              className="absolute inset-0 bg-[#1D1D1F]/40 backdrop-blur-md"
            ></motion.div>

            {/* Modal Card */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.5 }}
              className="bg-white/95 backdrop-blur-2xl rounded-3xl max-w-2xl w-full p-8 shadow-2xl border border-white/20 relative z-10 flex flex-col md:flex-row gap-8 max-h-[85vh] overflow-y-auto"
            >
              {/* Close Button */}
              <button 
                onClick={() => setSelectedReg(null)}
                className="absolute top-4 right-4 p-2 text-apple-subtext hover:text-apple-text rounded-full hover:bg-apple-hover transition-colors cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              {/* Left Side: Bento-Style Details */}
              <div className="flex-1 space-y-6">
                <div>
                  <h3 className="text-2xl font-black text-apple-text leading-tight">{selectedReg.user_name}</h3>
                  <p className="text-sm text-apple-subtext font-medium">{selectedReg.user_email}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Distance Pill */}
                  <div className="bg-[#F5F5F7] p-4 rounded-2xl border border-gray-150">
                    <span className="text-[10px] uppercase font-bold text-apple-subtext block tracking-wider mb-1">Distance</span>
                    <span className="text-base font-extrabold text-apple-text uppercase">{selectedReg.distance}</span>
                  </div>

                  {/* T-Shirt Size */}
                  <div className="bg-[#F5F5F7] p-4 rounded-2xl border border-gray-150">
                    <span className="text-[10px] uppercase font-bold text-apple-subtext block tracking-wider mb-1">T-Shirt Size</span>
                    <span className="text-base font-extrabold text-apple-text uppercase">{selectedReg.tshirt_size}</span>
                  </div>

                  {/* BIB Number */}
                  <div className="bg-[#F5F5F7] p-4 rounded-2xl border border-gray-150 col-span-2 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-apple-subtext block tracking-wider mb-0.5">BIB Number</span>
                      <span className="text-lg font-mono font-black text-primary">{selectedReg.bib_number || 'Not Assigned'}</span>
                    </div>
                    {selectedReg.status === 'registered' && (
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleApprove(selectedReg.id)}
                        className="bg-primary hover:bg-[#6E6CD9] text-white px-3 py-1.5 rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
                      >
                        Approve
                      </motion.button>
                    )}
                    {selectedReg.status === 'confirmed' && (
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleAssignBib(selectedReg.id, "")}
                        className="bg-emerald-500 hover:bg-[#2fb24e] text-white px-3 py-1.5 rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
                      >
                        Auto-Assign BIB
                      </motion.button>
                    )}
                  </div>

                  {/* Emergency Contact */}
                  <div className="bg-[#F5F5F7] p-4 rounded-2xl border border-gray-150 col-span-2">
                    <span className="text-[10px] uppercase font-bold text-apple-subtext block tracking-wider mb-1">Emergency Contact</span>
                    <span className="text-sm font-semibold text-apple-text">{selectedReg.emergency_contact}</span>
                  </div>
                </div>

                <div className="flex gap-2 items-center">
                  <span className="text-xs font-bold text-apple-subtext">Current Status:</span>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full border ${getStatusColor(selectedReg.status)}`}>
                    {getStatusLabel(selectedReg.status)}
                  </span>
                </div>
              </div>

              {/* Right Side: Timeline History */}
              <div className="w-full md:w-64 border-t md:border-t-0 md:border-l border-gray-150 pt-6 md:pt-0 md:pl-6 flex flex-col">
                <h4 className="font-extrabold text-apple-text text-sm mb-4 tracking-tight">Status Timeline</h4>
                
                {loadingHistory ? (
                  <div className="flex flex-col items-center justify-center py-10 text-apple-subtext gap-2">
                    <svg className="animate-spin h-5 w-5 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span className="text-xs font-semibold">Loading timeline...</span>
                  </div>
                ) : (
                  <div className="relative border-l border-gray-200 pl-4 space-y-5 flex-1 min-h-[150px] overflow-y-auto pr-1">
                    {statusHistory.map((step, idx) => (
                      <div key={step.id || idx} className="relative">
                        {/* Dot */}
                        <div className="absolute -left-[21px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white bg-primary shadow-sm"></div>
                        
                        {/* Step Details */}
                        <div>
                          <p className="text-xs font-bold text-apple-text leading-tight">
                            {getStatusLabel(step.to_status)}
                          </p>
                          <p className="text-[10px] text-apple-subtext mt-0.5 font-medium">
                            By {step.actor_name}
                          </p>
                          <p className="text-[9px] text-apple-subtext/80 font-mono mt-0.5">
                            {new Date(step.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                    
                    {statusHistory.length === 0 && (
                      <div className="text-xs text-apple-subtext py-4 italic">No timeline entries found</div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { api } from '../../api';
import { useStore } from '../../store';
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { motion, AnimatePresence } from 'framer-motion';
import AppSidebar from '../AppSidebar';

const columnHelper = createColumnHelper();

const STATUS_COLORS = {
  registered:    'badge badge-registered',
  approved:      'badge badge-approved',
  confirmed:     'badge badge-confirmed',
  bib_collected: 'badge badge-bib_collected',
  certified:     'badge badge-certified',
};

const STATUS_LABELS = {
  registered:    'Registered',
  approved:      'Approved',
  confirmed:     'Confirmed',
  bib_collected: 'BIB Collected',
  certified:     'Certified',
};

export default function Registrations() {
  const [data, setData] = useState([]);
  const [bibInput, setBibInput] = useState({});
  const [timeInput, setTimeInput] = useState({});
  const [filters, setFilters] = useState({ status: '', distance: '', name: '' });
  const [selectedReg, setSelectedReg] = useState(null);
  const [statusHistory, setStatusHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const user = useStore(state => state.user);

  const fetchData = async () => {
    try {
      const params = {};
      if (filters.status)   params.status   = filters.status;
      if (filters.distance) params.distance = filters.distance;
      if (filters.name)     params.name     = filters.name;
      const res = await api.get('/organizer/registrations', { params });
      setData(res.data);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    const t = setTimeout(fetchData, 300);
    return () => clearTimeout(t);
  }, [filters]);

  const handleApprove = async (id) => {
    try {
      await api.patch(`/organizer/registrations/${id}/approve`);
      fetchData();
      if (selectedReg?.id === id) {
        const res = await api.get('/organizer/registrations');
        const updated = res.data.find(r => r.id === id);
        if (updated) setSelectedReg(updated);
        loadHistory(id);
      }
    } catch (err) { console.error(err); }
  };

  const handleAssignBib = async (id, customBib = '') => {
    try {
      await api.patch(`/organizer/registrations/${id}/bib`, { bib_number: customBib });
      setBibInput(prev => ({ ...prev, [id]: '' }));
      fetchData();
      if (selectedReg?.id === id) {
        const res = await api.get('/organizer/registrations');
        const updated = res.data.find(r => r.id === id);
        if (updated) setSelectedReg(updated);
        loadHistory(id);
      }
    } catch (err) { console.error(err); }
  };

  const handleEnterTime = async (id) => {
    if (!timeInput[id]) return;
    try {
      await api.patch(`/organizer/registrations/${id}/finish-time`, { finish_time: timeInput[id] });
      setTimeInput(prev => ({ ...prev, [id]: '' }));
      fetchData();
      if (selectedReg?.id === id) {
        const res = await api.get('/organizer/registrations');
        const updated = res.data.find(r => r.id === id);
        if (updated) setSelectedReg(updated);
        loadHistory(id);
      }
    } catch (err) { console.error(err); }
  };

  const loadHistory = async (regId) => {
    setLoadingHistory(true);
    try {
      const res = await api.get(`/organizer/registrations/${regId}/history`);
      setStatusHistory(res.data);
    } catch (err) { console.error(err); }
    finally { setLoadingHistory(false); }
  };

  const openProfile = (reg) => { setSelectedReg(reg); loadHistory(reg.id); };

  const columns = [
    columnHelper.accessor('id', {
      header: '#',
      cell: info => <span className="text-neutral-400 font-mono text-xs">{info.getValue()}</span>
    }),
    columnHelper.accessor('user_name', {
      header: 'Name',
      cell: props => (
        <button
          onClick={() => openProfile(props.row.original)}
          className="font-medium text-brand-600 hover:text-brand-700 text-left cursor-pointer"
        >
          {props.row.original.user_name || '—'}
        </button>
      )
    }),
    columnHelper.accessor('user_email', {
      header: 'Email',
      cell: info => <span className="text-neutral-500 text-xs">{info.getValue() || '—'}</span>
    }),
    columnHelper.accessor('distance', {
      header: 'Dist.',
      cell: info => (
        <span className="badge bg-neutral-100 text-neutral-600 border border-neutral-200">
          {info.getValue()?.toUpperCase()}
        </span>
      )
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: info => {
        const val = info.getValue();
        return <span className={STATUS_COLORS[val] || 'badge'}>{STATUS_LABELS[val] || val}</span>;
      }
    }),
    columnHelper.accessor('bib_number', {
      header: 'BIB',
      cell: info => <span className="font-mono font-semibold text-neutral-800 text-xs">{info.getValue() || '—'}</span>
    }),
    columnHelper.accessor('finish_time', {
      header: 'Finish',
      cell: info => <span className="font-mono text-xs text-neutral-600">{info.getValue() || '—'}</span>
    }),
    columnHelper.display({
      id: 'actions',
      header: 'Actions',
      cell: props => {
        const row = props.row.original;
        return (
          <div className="flex items-center gap-2">
            {row.status === 'registered' && (
              <button onClick={() => handleApprove(row.id)} className="btn-primary btn-sm">
                Approve
              </button>
            )}
            {row.status === 'confirmed' && (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleAssignBib(row.id, '')}
                  className="btn-success btn-sm text-xs"
                >
                  Auto BIB
                </button>
                <div className="flex items-center border border-neutral-200 rounded-md overflow-hidden bg-white">
                  <input
                    className="px-2 py-1 w-16 text-xs text-neutral-700 focus:outline-none bg-transparent"
                    placeholder="BIB…"
                    value={bibInput[row.id] || ''}
                    onChange={e => setBibInput({ ...bibInput, [row.id]: e.target.value })}
                  />
                  <button
                    className="bg-neutral-100 hover:bg-neutral-200 px-2 py-1 text-xs font-medium text-neutral-700 border-l border-neutral-200 transition-colors cursor-pointer"
                    onClick={() => handleAssignBib(row.id, bibInput[row.id] || '')}
                  >
                    Set
                  </button>
                </div>
              </div>
            )}
            {row.status === 'bib_collected' && (
              <div className="flex items-center gap-1.5">
                <input
                  className="form-input py-1 px-2 text-xs w-24"
                  placeholder="hh:mm:ss"
                  value={timeInput[row.id] || ''}
                  onChange={e => setTimeInput({ ...timeInput, [row.id]: e.target.value })}
                />
                <button onClick={() => handleEnterTime(row.id)} className="btn-success btn-sm text-xs">
                  Save
                </button>
              </div>
            )}
          </div>
        );
      }
    }),
  ];

  const table = useReactTable({ data, columns, getCoreRowModel: getCoreRowModel() });
  const role = user?.role === 'volunteer' ? 'volunteer' : 'organizer';



  return (
    <div className="app-shell">
      <AppSidebar role={role} />
      <div className="page-content">
        <div className="page-header">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h1 className="page-title">Registrations</h1>
              <p className="page-subtitle">{data.length} entries</p>
            </div>
            {/* Filters */}
            <div className="flex flex-wrap gap-2">
              <input
                className="form-input py-2 text-xs w-44"
                placeholder="Search by name…"
                value={filters.name}
                onChange={e => setFilters({ ...filters, name: e.target.value })}
              />
              <select
                className="form-select py-2 text-xs w-36"
                value={filters.distance}
                onChange={e => setFilters({ ...filters, distance: e.target.value })}
              >
                <option value="">All distances</option>
                <option value="5k">5K</option>
                <option value="10k">10K</option>
                <option value="21k">Half Marathon</option>
                <option value="42k">Full Marathon</option>
              </select>
              <select
                className="form-select py-2 text-xs w-36"
                value={filters.status}
                onChange={e => setFilters({ ...filters, status: e.target.value })}
              >
                <option value="">All statuses</option>
                <option value="registered">Registered</option>
                <option value="approved">Approved</option>
                <option value="confirmed">Confirmed</option>
                <option value="bib_collected">BIB Collected</option>
                <option value="certified">Certified</option>
              </select>
            </div>
          </div>
        </div>

        <div className="page-body">
          <div className="card overflow-hidden">
            <table className="data-table">
              <thead>
                {table.getHeaderGroups().map(hg => (
                  <tr key={hg.id} className="border-b border-neutral-200">
                    {hg.headers.map(h => (
                      <th key={h.id} className="py-3 px-4 text-left text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                        {flexRender(h.column.columnDef.header, h.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map(row => (
                  <tr key={row.id} className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50 transition-colors">
                    {row.getVisibleCells().map(cell => (
                      <td key={cell.id} className="py-3.5 px-4 text-sm">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
                {data.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-16 text-center text-neutral-400 text-sm">
                      No registrations found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Profile Modal */}
      <AnimatePresence>
        {selectedReg && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedReg(null)}
              className="absolute inset-0 bg-neutral-900/50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ type: 'spring', duration: 0.3 }}
              className="bg-white rounded-xl max-w-2xl w-full shadow-apple-lg relative z-10 flex flex-col md:flex-row overflow-hidden max-h-[85vh]"
            >
              {/* Left: Details */}
              <div className="flex-1 p-6 overflow-y-auto">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-neutral-900">{selectedReg.user_name}</h3>
                    <p className="text-sm text-neutral-500">{selectedReg.user_email}</p>
                  </div>
                  <button
                    onClick={() => setSelectedReg(null)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  {[
                    ['Distance', selectedReg.distance?.toUpperCase()],
                    ['T-Shirt', selectedReg.tshirt_size],
                    ['BIB Number', selectedReg.bib_number || 'Not assigned'],
                    ['Emergency', selectedReg.emergency_contact],
                  ].map(([label, val]) => (
                    <div key={label} className="bg-neutral-50 border border-neutral-200 rounded-lg p-3">
                      <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wide mb-0.5">{label}</p>
                      <p className="text-sm font-semibold text-neutral-800">{val}</p>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-neutral-500">Status:</span>
                  <span className={STATUS_COLORS[selectedReg.status] || 'badge'}>
                    {STATUS_LABELS[selectedReg.status] || selectedReg.status}
                  </span>
                </div>

                {selectedReg.status === 'registered' && (
                  <button
                    onClick={() => handleApprove(selectedReg.id)}
                    className="btn-primary mt-4 text-xs"
                  >
                    Approve Registration
                  </button>
                )}
                {selectedReg.status === 'confirmed' && (
                  <button
                    onClick={() => handleAssignBib(selectedReg.id, '')}
                    className="btn-success mt-4 text-xs"
                  >
                    Auto-Assign BIB
                  </button>
                )}
              </div>

              {/* Right: Timeline */}
              <div className="w-full md:w-56 bg-neutral-50 border-t md:border-t-0 md:border-l border-neutral-200 p-5 flex flex-col overflow-y-auto">
                <h4 className="text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-4">Timeline</h4>
                {loadingHistory ? (
                  <div className="flex items-center gap-2 text-xs text-neutral-400 py-4">
                    <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                    Loading…
                  </div>
                ) : (
                  <div className="space-y-4">
                    {statusHistory.map((step, idx) => (
                      <div key={step.id || idx} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className="w-2 h-2 rounded-full bg-brand-600 mt-1 shrink-0" />
                          {idx < statusHistory.length - 1 && <div className="w-px flex-1 bg-neutral-200 mt-1" />}
                        </div>
                        <div className="pb-3">
                          <p className="text-xs font-semibold text-neutral-800 leading-tight">
                            {STATUS_LABELS[step.to_status] || step.to_status}
                          </p>
                          <p className="text-[10px] text-neutral-500 mt-0.5">by {step.actor_name}</p>
                          <p className="text-[10px] text-neutral-400 font-mono">
                            {new Date(step.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                    {statusHistory.length === 0 && (
                      <p className="text-xs text-neutral-400 italic">No history yet.</p>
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

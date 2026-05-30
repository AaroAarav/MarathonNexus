import { useState, useEffect } from 'react';
import { api } from '../../api';
import { Link } from 'react-router-dom';
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table';

const columnHelper = createColumnHelper();

export default function Registrations() {
  const [data, setData] = useState([]);
  const [bibInput, setBibInput] = useState({});
  const [timeInput, setTimeInput] = useState({});

  const fetchData = async () => {
    try {
      const res = await api.get('/organizer/registrations');
      setData(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAssignBib = async (id) => {
    if (!bibInput[id]) return;
    try {
      await api.patch(`/organizer/registrations/${id}/bib`, { bib_number: bibInput[id] });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEnterTime = async (id) => {
    if (!timeInput[id]) return;
    try {
      await api.patch(`/organizer/registrations/${id}/finish-time`, { finish_time: timeInput[id] });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const columns = [
    columnHelper.accessor('id', { header: 'ID' }),
    columnHelper.accessor('distance', { header: 'Distance' }),
    columnHelper.accessor('status', { header: 'Status' }),
    columnHelper.accessor('bib_number', { 
      header: 'BIB',
      cell: info => info.getValue() || '-'
    }),
    columnHelper.accessor('finish_time', { 
      header: 'Time',
      cell: info => info.getValue() || '-'
    }),
    columnHelper.display({
      id: 'actions',
      header: 'Actions',
      cell: props => {
        const row = props.row.original;
        return (
          <div className="flex gap-2">
            {row.status === 'registered' && (
              <div className="flex gap-1">
                <input 
                  className="border p-1 rounded w-20 text-sm" 
                  placeholder="BIB..." 
                  value={bibInput[row.id] || ''}
                  onChange={e => setBibInput({...bibInput, [row.id]: e.target.value})}
                />
                <button 
                  className="bg-primary text-white px-2 py-1 rounded text-sm"
                  onClick={() => handleAssignBib(row.id)}
                >Assign</button>
              </div>
            )}
            {row.status === 'bib_collected' && (
              <div className="flex gap-1">
                <input 
                  className="border p-1 rounded w-24 text-sm" 
                  placeholder="00:00:00" 
                  value={timeInput[row.id] || ''}
                  onChange={e => setTimeInput({...timeInput, [row.id]: e.target.value})}
                />
                <button 
                  className="bg-secondary text-white px-2 py-1 rounded text-sm"
                  onClick={() => handleEnterTime(row.id)}
                >Save Time</button>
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

  return (
    <div className="min-h-screen bg-gray-100 flex">
      <div className="w-64 bg-dark text-white p-6">
        <h2 className="text-2xl font-bold mb-8">Organizer</h2>
        <nav className="space-y-4">
          <Link to="/organizer/dashboard" className="block hover:text-gray-300">Dashboard</Link>
          <Link to="/organizer/registrations" className="block text-primary">Registrations</Link>
          <Link to="/organizer/notifications" className="block hover:text-gray-300">Notifications</Link>
          <Link to="/organizer/tasks" className="block hover:text-gray-300">Tasks</Link>
          <Link to="/organizer/volunteers" className="block hover:text-gray-300">Volunteers</Link>
        </nav>
      </div>
      
      <div className="flex-1 p-10">
        <h1 className="text-3xl font-bold mb-8">Registrations</h1>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-x-auto p-4">
          <table className="w-full text-left border-collapse">
            <thead>
              {table.getHeaderGroups().map(headerGroup => (
                <tr key={headerGroup.id} className="border-b">
                  {headerGroup.headers.map(header => (
                    <th key={header.id} className="p-3 text-gray-600 font-semibold text-sm uppercase">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map(row => (
                <tr key={row.id} className="border-b last:border-0 hover:bg-gray-50">
                  {row.getVisibleCells().map(cell => (
                    <td key={cell.id} className="p-3">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

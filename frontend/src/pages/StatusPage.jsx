import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Check, Download } from 'lucide-react';

const STAGES = ['registered', 'approved', 'confirmed', 'bib_collected', 'certified'];
const STAGE_NAMES = ['Registered', 'Approved & BIB Assigned', 'Participation Confirmed', 'BIB Collected', 'Finished & Certified'];

export default function StatusPage() {
  const navigate = useNavigate();
  const [reg, setReg] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    try {
      const res = await api.get('/registrations/me');
      setReg(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    
    let ws;
    if (reg && reg.id) {
      ws = new WebSocket(`ws://localhost/api/v1/ws/status/${reg.id}`);
      ws.onmessage = (event) => {
        // When status updates, refetch the full data (to get bib_number, etc)
        fetchStatus();
      };
    }
    
    return () => {
      if (ws) ws.close();
    };
  }, [reg?.id]);

  const handleConfirm = async () => {
    try {
      await api.post('/registrations/me/confirm');
      fetchStatus();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading...</div>;
  if (!reg) return <div className="p-8 text-center">No registration found.</div>;

  const currentStageIndex = STAGES.indexOf(reg.status);

  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-12">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold mb-12">Your Status</h1>
        
        <div className="bg-white rounded-3xl shadow-lg p-8 mb-8">
          <div className="flex flex-col md:flex-row justify-between mb-12 relative">
            <div className="absolute top-6 left-0 w-full h-1 bg-gray-200 hidden md:block z-0"></div>
            <div className="absolute top-6 left-0 h-1 bg-primary hidden md:block z-0 transition-all duration-500" 
                 style={{ width: `${(currentStageIndex / (STAGES.length - 1)) * 100}%` }}></div>
            
            {STAGES.map((stage, index) => {
              const isCompleted = index <= currentStageIndex;
              const isActive = index === currentStageIndex;
              return (
                <div key={stage} className="relative z-10 flex flex-col items-center mb-6 md:mb-0">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg mb-3 transition-colors ${
                    isCompleted ? 'bg-primary text-white shadow-lg shadow-primary/40' : 'bg-gray-200 text-gray-400'
                  }`}>
                    {isCompleted ? <Check size={20} /> : index + 1}
                  </div>
                  <p className={`text-sm font-medium text-center max-w-[100px] ${isActive ? 'text-primary' : 'text-gray-500'}`}>
                    {STAGE_NAMES[index]}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="bg-gray-50 rounded-2xl p-6 border">
            <h3 className="text-xl font-bold mb-4">Registration Details</h3>
            <div className="grid grid-cols-2 gap-y-4">
              <div><p className="text-sm text-gray-500">Distance</p><p className="font-semibold">{reg.distance}</p></div>
              <div><p className="text-sm text-gray-500">T-Shirt Size</p><p className="font-semibold">{reg.tshirt_size}</p></div>
              
              {reg.bib_number && (
                <div className="col-span-2 mt-4 p-4 bg-blue-50 text-blue-900 rounded-xl border border-blue-100 flex justify-between items-center">
                  <div><p className="text-sm opacity-80">Your BIB Number</p><p className="text-3xl font-black font-mono tracking-widest">{reg.bib_number}</p></div>
                </div>
              )}
            </div>
            
            <div className="mt-8 flex gap-4">
              <button 
                onClick={handleConfirm}
                disabled={reg.status !== 'approved'}
                className={`flex-1 py-3 rounded-xl font-bold transition ${reg.status === 'approved' ? 'bg-secondary text-white hover:bg-emerald-600' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
              >
                Confirm Participation
              </button>
              
              <button 
                onClick={() => {
                  window.open(`/api/v1/certificates/${reg.id}/download`, '_blank');
                }}
                disabled={reg.status !== 'certified'}
                className={`flex-1 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition ${reg.status === 'certified' ? 'bg-primary text-white hover:bg-blue-600' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
              >
                <Download size={20} /> Download Certificate
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

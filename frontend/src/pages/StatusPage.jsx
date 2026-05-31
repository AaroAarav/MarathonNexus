import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Check, Download, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { useStore } from '../store';

const STAGES = ['registered', 'approved', 'confirmed', 'bib_collected', 'certified'];
const STAGE_NAMES = ['Registered', 'Approved', 'Confirmed', 'BIB Collected', 'Certified'];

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
      const token = useStore.getState().token;
      const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
      ws = new WebSocket(`${protocol}://${window.location.host}/api/v1/ws/status/${reg.id}?token=${token}`);
      ws.onmessage = (event) => {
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

  if (loading) {
    return (
      <div className="min-h-screen bg-apple-bg flex items-center justify-center text-apple-subtext">
        <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.5 }}>
          Loading your status...
        </motion.div>
      </div>
    );
  }

  if (!reg) {
    return (
      <div className="min-h-screen bg-apple-bg flex flex-col items-center justify-center text-apple-subtext p-6">
        <p className="mb-4">No active registration found.</p>
        <button onClick={() => navigate('/')} className="px-5 py-2 bg-white rounded-xl shadow-apple-sm border border-gray-200/50 hover:bg-apple-hover text-apple-text text-sm cursor-pointer transition-colors">
          Go Home
        </button>
      </div>
    );
  }

  const currentStageIndex = STAGES.indexOf(reg.status);

  return (
    <div className="min-h-screen bg-apple-bg text-apple-text overflow-x-hidden relative">
      <div className="max-w-3xl mx-auto px-6 pt-24 pb-16 relative z-10">
        
        {/* Navigation Back */}
        <button 
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 text-sm text-apple-subtext hover:text-apple-text mb-8 group cursor-pointer transition-colors"
        >
          <ArrowLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" />
          <span>Home</span>
        </button>

        <h1 className="text-4xl font-extrabold tracking-tight mb-12 bg-clip-text text-transparent bg-gradient-to-b from-[#1D1D1F] to-[#515154]">
          Your Race Journey
        </h1>

        {/* Progress Tracker Card - Floating with Level 2 shadow */}
        <div className="bg-white rounded-3xl p-8 mb-8 shadow-apple-md border border-gray-100">
          
          {/* Horizontal Progress Timeline */}
          <div className="relative flex flex-col md:flex-row justify-between mb-16 items-center">
            
            {/* Background Line */}
            <div className="absolute top-6 left-0 w-full h-[2px] bg-apple-border/50 hidden md:block z-0"></div>
            
            {/* Animated Completed Progress Line */}
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${(currentStageIndex / (STAGES.length - 1)) * 100}%` }}
              transition={{ type: "spring", stiffness: 80, damping: 20 }}
              className="absolute top-6 left-0 h-[2px] bg-primary hidden md:block z-0 shadow-apple-glow"
            ></motion.div>

            {STAGES.map((stage, index) => {
              const isCompleted = index < currentStageIndex;
              const isActive = index === currentStageIndex;
              const isFuture = index > currentStageIndex;

              return (
                <div key={stage} className="relative z-10 flex flex-col items-center mb-6 md:mb-0">
                  {/* Step Node */}
                  <motion.div 
                    initial={{ scale: 0.8 }}
                    animate={{ 
                      scale: isActive ? 1.1 : 1,
                    }}
                    transition={{ type: "spring", stiffness: 200, damping: 15 }}
                    className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm mb-3 border-2 transition-all ${
                      isCompleted 
                        ? 'bg-[#5856D6] border-[#5856D6] text-white shadow-apple-glow' 
                        : isActive 
                          ? 'border-[#5856D6] bg-white text-primary shadow-apple-glow animate-pulse-glow'
                          : 'border-apple-border bg-white text-apple-subtext'
                    }`}
                  >
                    {isCompleted ? <Check size={18} /> : index + 1}
                  </motion.div>
                  
                  {/* Step Label */}
                  <p className={`text-xs font-bold uppercase tracking-wider text-center max-w-[100px] ${isActive ? 'text-primary' : isCompleted ? 'text-apple-text' : 'text-apple-subtext'}`}>
                    {STAGE_NAMES[index]}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Details & Actions Card */}
          <div className="bg-apple-bg/50 border border-gray-200/40 rounded-2xl p-6">
            <h3 className="text-lg font-bold mb-6 text-apple-text border-b border-apple-border/30 pb-3">Registration Details</h3>
            
            <div className="grid grid-cols-2 gap-y-6 gap-x-4 mb-8">
              <div>
                <p className="text-[10px] font-bold text-apple-subtext uppercase tracking-wider mb-1">Distance</p>
                <p className="font-semibold text-apple-text">{reg.distance?.toUpperCase()}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-apple-subtext uppercase tracking-wider mb-1">T-Shirt Size</p>
                <p className="font-semibold text-apple-text">{reg.tshirt_size}</p>
              </div>
              
              {reg.bib_number && (
                <div className="col-span-2 p-5 bg-[#5856D6]/5 rounded-2xl border border-[#5856D6]/20 flex justify-between items-center">
                  <div>
                    <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-1">Your BIB Number</p>
                    <p className="text-5xl font-black font-mono tracking-wider text-primary mb-2">{reg.bib_number}</p>
                    <p className="text-[10px] font-bold text-apple-subtext uppercase tracking-wider">Show this QR to check-in</p>
                  </div>
                  <div className="flex flex-col items-center bg-white p-2.5 rounded-2xl shadow-apple-sm border border-gray-100/50">
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${reg.bib_number}`} 
                      alt="Check-in QR Code" 
                      className="w-[120px] h-[120px] rounded-lg"
                    />
                    <span className="text-[9px] font-bold text-[#86868B] uppercase tracking-widest mt-1.5">Check-in QR</span>
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons Row */}
            <div className="flex flex-col sm:flex-row gap-4">
              <motion.button 
                whileHover={reg.status === 'approved' ? { scale: 1.02, y: -1 } : {}}
                whileTap={reg.status === 'approved' ? { scale: 0.97, y: 0 } : {}}
                onClick={handleConfirm}
                disabled={reg.status !== 'approved'}
                animate={reg.status === 'approved' ? {
                  boxShadow: ["0 0 0px rgba(88,86,214,0.1)", "0 0 15px rgba(88,86,214,0.4)", "0 0 0px rgba(88,86,214,0.1)"]
                } : {}}
                transition={reg.status === 'approved' ? { repeat: Infinity, duration: 2 } : {}}
                className={`flex-1 py-4 rounded-2xl font-bold text-center transition-all cursor-pointer ${
                  reg.status === 'approved' 
                    ? 'bg-secondary text-white shadow-apple-glow hover:bg-[#2fb24e]' 
                    : 'bg-apple-bg text-apple-subtext border border-apple-border/50 cursor-not-allowed'
                }`}
              >
                Confirm Participation
              </motion.button>
              
              <motion.button 
                whileHover={reg.status === 'certified' ? { scale: 1.02, y: -1 } : {}}
                whileTap={reg.status === 'certified' ? { scale: 0.97, y: 0 } : {}}
                onClick={() => {
                  window.open(`/api/v1/certificates/${reg.id}/download`, '_blank');
                }}
                disabled={reg.status !== 'certified'}
                className={`flex-1 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  reg.status === 'certified' 
                    ? 'bg-primary text-white shadow-apple-glow hover:bg-[#4846c4]' 
                    : 'bg-apple-bg text-apple-subtext border border-apple-border/50 cursor-not-allowed'
                }`}
              >
                <Download size={18} /> 
                <span>Download Certificate</span>
              </motion.button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

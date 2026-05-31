import { useState, useEffect } from 'react';
import { api } from '../api';
import { motion } from 'framer-motion';

export default function CertificatePage() {
  const [regId, setRegId] = useState(null);

  useEffect(() => {
    const fetchMe = async () => {
      try {
        const res = await api.get('/registrations/me');
        setRegId(res.data.id);
      } catch (err) {
        console.error(err);
      }
    };
    fetchMe();
  }, []);

  const downloadCertificate = () => {
    if (!regId) return;
    const url = `${api.defaults.baseURL}/certificates/${regId}/download`;
    window.open(url, '_blank');
  };

  return (
    <div className="min-h-screen bg-dark p-6 md:p-12 flex flex-col items-center justify-center relative">
      <div className="absolute top-1/3 right-1/4 w-[350px] h-[350px] bg-primary/5 rounded-full blur-[110px] pointer-events-none"></div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full glass-glassy rounded-3xl p-8 text-center shadow-2xl relative z-10"
      >
        <div className="w-20 h-20 bg-secondary/10 border border-secondary/20 text-secondary rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_0_15px_rgba(48,209,88,0.15)]">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
          </svg>
        </div>
        <h2 className="text-3xl font-extrabold mb-3 bg-clip-text text-transparent bg-gradient-to-b from-light to-muted">
          Congratulations!
        </h2>
        <p className="text-sm text-muted mb-8">Your official finisher certificate is ready for download.</p>
        
        <motion.button 
          whileTap={{ scale: 0.97 }}
          onClick={downloadCertificate}
          disabled={!regId}
          className="w-full py-4 bg-primary text-light font-bold rounded-full shadow-[0_0_15px_rgba(41,151,255,0.2)] hover:bg-primary/95 transition-all cursor-pointer disabled:opacity-50"
        >
          Download PDF Certificate
        </motion.button>
      </motion.div>
    </div>
  );
}

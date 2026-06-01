import { useState, useEffect } from 'react';
import { api } from '../api';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

export default function CertificatePage() {
  const [regId, setRegId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMe = async () => {
      try { const res = await api.get('/registrations/me'); setRegId(res.data.id); }
      catch (err) { console.error(err); }
    };
    fetchMe();
  }, []);

  const downloadCertificate = () => {
    if (!regId) return;
    const url = `${api.defaults.baseURL}/certificates/${regId}/download`;
    window.open(url, '_blank');
  };

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col items-center justify-center p-6">
      {/* Topbar */}
      <div className="fixed top-0 left-0 right-0 bg-white border-b border-neutral-200 px-6 h-14 flex items-center">
        <button
          onClick={() => navigate('/status')}
          className="text-sm text-neutral-500 hover:text-neutral-900 transition-colors cursor-pointer"
        >
          ← Back to status
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', duration: 0.5 }}
        className="card-padded max-w-sm w-full text-center mt-14"
      >
        <div className="w-16 h-16 bg-emerald-50 border border-emerald-200 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-5">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
          </svg>
        </div>

        <h2 className="text-xl font-bold text-neutral-900 mb-1">Congratulations!</h2>
        <p className="text-sm text-neutral-500 mb-6">Your official finisher certificate is ready for download.</p>

        <button
          onClick={downloadCertificate}
          disabled={!regId}
          className="btn-primary w-full justify-center py-2.5"
        >
          Download PDF Certificate
        </button>
      </motion.div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { api } from '../api';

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
    const url = `${api.defaults.baseURL}/certificates/${regId}`;
    window.open(url, '_blank');
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-12 flex flex-col items-center justify-center">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center">
        <div className="w-24 h-24 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>
        </div>
        <h2 className="text-3xl font-bold mb-4">Congratulations!</h2>
        <p className="text-gray-600 mb-8">Your official marathon certificate is ready.</p>
        
        <button 
          onClick={downloadCertificate}
          disabled={!regId}
          className="w-full py-4 bg-primary text-white rounded-xl font-bold hover:bg-blue-600 transition"
        >
          Download PDF Certificate
        </button>
      </div>
    </div>
  );
}

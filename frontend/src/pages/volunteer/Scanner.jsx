import { useState, useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { api } from '../../api';
import Layout from './Layout';

export default function Scanner() {
  const [scanResult, setScanResult] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const scanner = new Html5QrcodeScanner('reader', {
      qrbox: { width: 250, height: 250 },
      fps: 5,
    }, false);

    scanner.render(onScanSuccess, onScanFailure);

    function onScanSuccess(decodedText) {
      setScanResult(decodedText);
      scanner.clear();
      processScan(decodedText);
    }

    function onScanFailure(_error) {
    }

    return () => {
      scanner.clear().catch(console.error);
    };
  }, []);

  const processScan = async (bibNumber) => {
    setMessage('');
    setError('');
    try {
      const res = await api.post('/volunteer/scan', { bib_number: bibNumber });
      setMessage(res.data.message);
    } catch (err) {
      setError(err.response?.data?.detail || 'Scan failed');
    }
  };

  return (
    <Layout>
      <div className="p-10 flex flex-col items-center">
        <h1 className="text-3xl font-bold mb-8">BIB Scanner</h1>
        
        <div className="bg-white p-6 rounded-3xl shadow-lg max-w-md w-full text-center">
          {!scanResult ? (
            <div>
              <div id="reader" className="w-full h-auto"></div>
              <p className="text-gray-500 mt-4 text-sm">Point camera at participant's BIB QR Code</p>
            </div>
          ) : (
            <div className="py-8">
              <h2 className="text-2xl font-bold text-dark mb-4">Scanned BIB: {scanResult}</h2>
              {message && <div className="p-4 bg-green-100 text-green-800 rounded-xl mb-6">{message}</div>}
              {error && <div className="p-4 bg-red-100 text-red-800 rounded-xl mb-6">{error}</div>}
              
              <button 
                onClick={() => {
                  setScanResult(null);
                  window.location.reload();
                }}
                className="bg-primary text-white font-bold py-3 px-8 rounded-xl hover:bg-blue-600 transition"
              >
                Scan Next
              </button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

import { useState, useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { api } from '../../api';
import Layout from './Layout';
import { motion } from 'framer-motion';

export default function Scanner() {
  const [scanResult, setScanResult] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [offlineQueue, setOfflineQueue] = useState([]);
  const [syncing, setSyncing] = useState(false);

  // Load offline queue on mount
  useEffect(() => {
    const queue = JSON.parse(localStorage.getItem('offline_scans') || '[]');
    setOfflineQueue(queue);
  }, []);

  // Sync function
  const syncOfflineScans = async () => {
    const queue = JSON.parse(localStorage.getItem('offline_scans') || '[]');
    if (queue.length === 0 || syncing) return;
    
    setSyncing(true);
    let remaining = [...queue];
    
    for (const item of queue) {
      try {
        await api.post('/volunteer/scan', { bib_number: item.bib_number });
        // Successfully synced, remove from remaining
        remaining = remaining.filter(x => x.bib_number !== item.bib_number);
        localStorage.setItem('offline_scans', JSON.stringify(remaining));
        setOfflineQueue(remaining);
      } catch (err) {
        console.error("Failed to sync offline scan for bib:", item.bib_number, err);
        // If it's a validation error (like bib already collected or participants not confirmed),
        // we should remove it so it doesn't block the queue forever.
        if (err.response?.status === 400 || err.response?.status === 404) {
          remaining = remaining.filter(x => x.bib_number !== item.bib_number);
          localStorage.setItem('offline_scans', JSON.stringify(remaining));
          setOfflineQueue(remaining);
        } else {
          // Likely network error is still present, stop syncing remainder
          break;
        }
      }
    }
    setSyncing(false);
  };

  // Listen for online events
  useEffect(() => {
    const handleOnline = () => {
      syncOfflineScans();
    };
    window.addEventListener('online', handleOnline);
    
    // Periodically attempt to sync every 15 seconds
    const interval = setInterval(syncOfflineScans, 15000);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      clearInterval(interval);
    };
  }, [syncing]);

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
    
    // Check if network is online
    if (!navigator.onLine) {
      saveOffline(bibNumber);
      return;
    }

    try {
      const res = await api.post('/volunteer/scan', { bib_number: bibNumber });
      setMessage(res.data.message);
    } catch (err) {
      if (err.message === 'Network Error' || !err.response) {
        saveOffline(bibNumber);
      } else {
        setError(err.response?.data?.detail || 'Scan failed');
      }
    }
  };

  const saveOffline = (bibNumber) => {
    const queue = JSON.parse(localStorage.getItem('offline_scans') || '[]');
    // Avoid duplicates in offline queue
    if (!queue.some(item => item.bib_number === bibNumber)) {
      const newQueue = [...queue, { bib_number: bibNumber, timestamp: new Date().toISOString() }];
      localStorage.setItem('offline_scans', JSON.stringify(newQueue));
      setOfflineQueue(newQueue);
    }
    setMessage('Saved scan offline! It will be automatically synced when connection is restored.');
  };

  return (
    <Layout>
      <div className="p-10 flex flex-col items-center">
        <h1 className="text-3xl font-extrabold tracking-tight mb-8 bg-clip-text text-transparent bg-gradient-to-b from-[#1D1D1F] to-[#515154]">
          BIB Scanner
        </h1>

        {/* Offline Queue Sync Indicator */}
        {offlineQueue.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-orange-50 border border-orange-200 text-orange-700 rounded-2xl text-xs font-semibold max-w-md w-full flex items-center justify-between shadow-sm"
          >
            <span>{offlineQueue.length} Scan(s) saved offline pending sync</span>
            <button 
              onClick={syncOfflineScans}
              disabled={syncing}
              className="px-3 py-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-[10px] font-bold tracking-wider uppercase transition-colors cursor-pointer disabled:opacity-50"
            >
              {syncing ? 'Syncing...' : 'Sync Now'}
            </button>
          </motion.div>
        )}
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-6 rounded-3xl max-w-md w-full text-center shadow-apple-md border border-gray-100"
        >
          {!scanResult ? (
            <div>
              <div id="reader" className="w-full h-auto rounded-2xl overflow-hidden border border-gray-150 bg-[#F5F5F7]"></div>
              <p className="text-apple-subtext mt-4 text-xs font-medium">Point your device camera at the participant's BIB QR Code</p>
            </div>
          ) : (
            <div className="py-8">
              <h2 className="text-2xl font-extrabold text-apple-text mb-4">Scanned BIB: {scanResult}</h2>
              {message && <div className="p-4 bg-emerald-50 border border-emerald-200 text-secondary rounded-2xl mb-6 text-sm font-semibold leading-relaxed">{message}</div>}
              {error && <div className="p-4 bg-red-50 border border-red-200 text-red-500 rounded-2xl mb-6 text-sm font-semibold">{error}</div>}
              
              <motion.button 
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.97, y: 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                onClick={() => {
                  setScanResult(null);
                  window.location.reload();
                }}
                className="bg-primary text-white font-semibold py-3.5 px-8 rounded-2xl shadow-apple-glow hover:bg-[#6E6CD9] transition-all cursor-pointer text-sm"
              >
                Scan Next
              </motion.button>
            </div>
          )}
        </motion.div>
      </div>
    </Layout>
  );
}

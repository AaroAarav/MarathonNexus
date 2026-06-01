import { useState, useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { api } from '../../api';
import Layout from './Layout';

export default function Scanner() {
  const [scanResult, setScanResult] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [offlineQueue, setOfflineQueue] = useState([]);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const queue = JSON.parse(localStorage.getItem('offline_scans') || '[]');
    setOfflineQueue(queue);
  }, []);

  const syncOfflineScans = async () => {
    const queue = JSON.parse(localStorage.getItem('offline_scans') || '[]');
    if (queue.length === 0 || syncing) return;
    setSyncing(true);
    let remaining = [...queue];
    for (const item of queue) {
      try {
        await api.post('/volunteer/scan', { bib_number: item.bib_number });
        remaining = remaining.filter(x => x.bib_number !== item.bib_number);
        localStorage.setItem('offline_scans', JSON.stringify(remaining));
        setOfflineQueue(remaining);
      } catch (err) {
        if (err.response?.status === 400 || err.response?.status === 404) {
          remaining = remaining.filter(x => x.bib_number !== item.bib_number);
          localStorage.setItem('offline_scans', JSON.stringify(remaining));
          setOfflineQueue(remaining);
        } else { break; }
      }
    }
    setSyncing(false);
  };

  useEffect(() => {
    const handleOnline = () => syncOfflineScans();
    window.addEventListener('online', handleOnline);
    const interval = setInterval(syncOfflineScans, 15000);
    return () => { window.removeEventListener('online', handleOnline); clearInterval(interval); };
  }, [syncing]);

  useEffect(() => {
    const scanner = new Html5QrcodeScanner('reader', { qrbox: { width: 240, height: 240 }, fps: 5 }, false);
    scanner.render(
      (decodedText) => { setScanResult(decodedText); scanner.clear(); processScan(decodedText); },
      () => {}
    );
    return () => scanner.clear().catch(console.error);
  }, []);

  const processScan = async (bibNumber) => {
    setMessage(''); setError('');
    if (!navigator.onLine) { saveOffline(bibNumber); return; }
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
    if (!queue.some(item => item.bib_number === bibNumber)) {
      const newQueue = [...queue, { bib_number: bibNumber, timestamp: new Date().toISOString() }];
      localStorage.setItem('offline_scans', JSON.stringify(newQueue));
      setOfflineQueue(newQueue);
    }
    setMessage('Saved offline. Will sync when connection is restored.');
  };

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">BIB Scanner</h1>
        <p className="page-subtitle">Scan participant QR codes to collect BIBs.</p>
      </div>

      <div className="page-body flex flex-col items-center">
        {offlineQueue.length > 0 && (
          <div className="mb-5 flex items-center justify-between w-full max-w-sm px-4 py-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg text-xs font-medium">
            <span>{offlineQueue.length} scan(s) pending sync</span>
            <button
              onClick={syncOfflineScans}
              disabled={syncing}
              className="btn-primary btn-sm text-xs bg-amber-600 border-0 hover:bg-amber-700 disabled:opacity-50"
            >
              {syncing ? 'Syncing…' : 'Sync now'}
            </button>
          </div>
        )}

        <div className="card p-6 w-full max-w-sm text-center">
          {!scanResult ? (
            <div>
              <div id="reader" className="w-full rounded-lg overflow-hidden bg-neutral-50 border border-neutral-200" />
              <p className="text-xs text-neutral-400 mt-3">Point camera at participant's BIB QR code</p>
            </div>
          ) : (
            <div className="py-6">
              <p className="text-xs text-neutral-400 uppercase tracking-wider font-semibold mb-1">Scanned BIB</p>
              <p className="text-4xl font-bold font-mono text-neutral-900 mb-5">{scanResult}</p>
              {message && (
                <div className="mb-4 px-4 py-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-sm">
                  {message}
                </div>
              )}
              {error && (
                <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                  {error}
                </div>
              )}
              <button
                onClick={() => { setScanResult(null); window.location.reload(); }}
                className="btn-primary w-full justify-center"
              >
                Scan next
              </button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useStore } from '../store';
import { motion } from 'framer-motion';

export default function Login() {
  const navigate = useNavigate();
  const setAuth = useStore(state => state.setAuth);
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/login', formData);
      const token = res.data.access_token;
      const userRes = await api.get('/auth/me', { headers: { Authorization: `Bearer ${token}` } });
      const user = userRes.data;
      setAuth(token, user);
      if (user.role === 'organizer') navigate('/organizer/dashboard');
      else if (user.role === 'volunteer') navigate('/volunteer/tasks');
      else navigate('/status');
    } catch (err) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      let errorMsg = 'Invalid email or password';
      if (err.response?.data?.detail) {
        if (Array.isArray(err.response.data.detail)) {
          errorMsg = err.response.data.detail.map(d => d.msg || JSON.stringify(d)).join(', ');
        } else {
          errorMsg = err.response.data.detail;
        }
      }
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      {/* Left brand panel */}
      <div className="auth-hero">
        <img
          src="https://images.unsplash.com/photo-1513593771513-7b58b6c4af38?q=80&w=2000&auto=format&fit=crop"
          alt="Marathon runners"
          className="absolute inset-0 w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-neutral-900/90 to-neutral-800/70" />
        <div className="absolute inset-0 flex flex-col justify-between p-12">
          <div className="text-white font-bold tracking-widest text-sm uppercase">
            Marathon<span style={{ color: '#818CF8' }}>Nexus</span>
          </div>
          <div>
            <h1 className="text-4xl font-bold text-white mb-3 leading-tight">
              Race management,<br />reimagined.
            </h1>
            <p className="text-neutral-400 text-sm leading-relaxed max-w-xs">
              The complete platform for organizing marathons, tracking runners, and managing volunteers in real time.
            </p>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="auth-panel">
        <motion.div
          className="auth-card"
          animate={shake ? { x: [-6, 6, -4, 4, -2, 2, 0] } : {}}
          transition={{ duration: 0.35 }}
        >
          <div className="mb-8">
            <h2 className="auth-title">Welcome back</h2>
            <p className="auth-subtitle">Sign in to your account to continue.</p>
          </div>

          {error && (
            <div className="mb-5 px-4 py-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="form-label">Email address</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                placeholder="you@example.com"
                className="form-input"
              />
            </div>
            <div>
              <label className="form-label">Password</label>
              <input
                type="password"
                required
                value={formData.password}
                onChange={e => setFormData({ ...formData, password: e.target.value })}
                placeholder="••••••••"
                className="form-input"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center py-2.5 mt-2"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-neutral-500">
            Don't have an account?{' '}
            <button
              onClick={() => navigate('/register')}
              className="text-brand-600 font-semibold hover:text-brand-700 bg-transparent border-0 cursor-pointer"
            >
              Register
            </button>
          </p>
        </motion.div>
      </div>
    </div>
  );
}

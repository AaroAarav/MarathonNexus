import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { motion } from 'framer-motion';

export default function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', password: '', role: 'participant',
    distance: '5k', tshirt_size: 'M', emergency_contact: '',
    domains: []
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/register', formData);
      const loginRes = await api.post('/auth/login', { email: formData.email, password: formData.password });
      const token = loginRes.data.access_token;
      if (formData.role === 'participant') {
        await api.post('/registrations', {
          event_id: 1,
          distance: formData.distance,
          tshirt_size: formData.tshirt_size,
          emergency_contact: formData.emergency_contact
        }, { headers: { Authorization: `Bearer ${token}` } });
      }
      navigate('/login');
    } catch (err) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      setError(err.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const field = (label, key, type = 'text', placeholder = '') => (
    <div>
      <label className="form-label">{label}</label>
      <input
        type={type}
        value={formData[key]}
        onChange={e => setFormData({ ...formData, [key]: e.target.value })}
        placeholder={placeholder}
        className="form-input"
      />
    </div>
  );

  const sel = (label, key, opts) => (
    <div>
      <label className="form-label">{label}</label>
      <select
        value={formData[key]}
        onChange={e => setFormData({ ...formData, [key]: e.target.value })}
        className="form-select"
      >
        {opts.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
    </div>
  );

  const toggleDomain = (domain) => {
    setFormData(prev => ({
      ...prev,
      domains: prev.domains.includes(domain)
        ? prev.domains.filter(d => d !== domain)
        : [...prev.domains, domain]
    }));
  };

  return (
    <div className="auth-container">
      {/* Left brand panel */}
      <div className="auth-hero">
        <img
          src="https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=2000&auto=format&fit=crop"
          alt="Marathon event organizers"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-neutral-900/90 to-neutral-800/70" />
        <div className="absolute inset-0 flex flex-col justify-between p-12">
          <div className="text-white font-bold tracking-widest text-sm uppercase">
            Marathon<span style={{ color: '#818CF8' }}>Nexus</span>
          </div>
          <div>
            <h1 className="text-4xl font-bold text-white mb-3 leading-tight">
              Join the race.<br />Track every step.
            </h1>
            <p className="text-neutral-400 text-sm leading-relaxed max-w-xs">
              Register as a runner or volunteer and experience marathon management like never before.
            </p>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="auth-panel overflow-y-auto">
        <motion.div
          className="w-full max-w-md"
          animate={shake ? { x: [-6, 6, -4, 4, -2, 2, 0] } : {}}
          transition={{ duration: 0.35 }}
        >
          <div className="mb-8">
            <h2 className="auth-title">Create account</h2>
            <p className="auth-subtitle">Join the MarathonNexus community today.</p>
          </div>

          {error && (
            <div className="mb-5 px-4 py-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {field('Full name', 'name', 'text', 'John Doe')}
              {field('Email address', 'email', 'email', 'you@example.com')}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {field('Phone number', 'phone', 'tel', '+1 555 000 0000')}
              {field('Password', 'password', 'password', '••••••••')}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {sel('Role', 'role', [
                { v: 'participant', l: 'Participant' },
                { v: 'volunteer',   l: 'Volunteer' },
              ])}
              {sel('T-shirt size', 'tshirt_size', [
                { v: 'S', l: 'Small' }, { v: 'M', l: 'Medium' },
                { v: 'L', l: 'Large' }, { v: 'XL', l: 'X-Large' },
              ])}
            </div>

            {formData.role === 'participant' && (
              <div className="grid grid-cols-2 gap-4">
                {sel('Distance', 'distance', [
                  { v: '5k',  l: '5K' },
                  { v: '10k', l: '10K' },
                  { v: '21k', l: 'Half Marathon' },
                  { v: '42k', l: 'Full Marathon' },
                ])}
                {field('Emergency contact', 'emergency_contact', 'text', '+1 555 999 9999')}
              </div>
            )}

            {formData.role === 'volunteer' && (
              <div className="mt-4">
                <label className="form-label mb-2">Preferred Domains</label>
                <div className="grid grid-cols-2 gap-2">
                  {['Logistics', 'Medical', 'Water Station', 'Route Management', 'BIB Distribution'].map(domain => (
                    <label key={domain} className="flex items-center gap-2 text-sm text-neutral-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.domains.includes(domain)}
                        onChange={() => toggleDomain(domain)}
                        className="rounded border-neutral-300 text-brand-600 focus:ring-brand-500"
                      />
                      {domain}
                    </label>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center py-2.5 mt-2"
            >
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-neutral-500">
            Already have an account?{' '}
            <button
              onClick={() => navigate('/login')}
              className="text-brand-600 font-semibold hover:text-brand-700 bg-transparent border-0 cursor-pointer"
            >
              Sign in
            </button>
          </p>
        </motion.div>
      </div>
    </div>
  );
}

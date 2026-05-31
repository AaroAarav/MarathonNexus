import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useStore } from '../store';
import { motion } from 'framer-motion';

function CustomInput({ label, value, onChange, type = "text", required = true }) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="relative mb-6">
      <label className="block text-[10px] font-bold uppercase tracking-widest text-apple-subtext mb-2">{label}</label>
      <motion.div 
        animate={{
          scale: focused ? 1.01 : 1,
          boxShadow: focused ? "0px 8px 24px rgba(0, 0, 0, 0.06), 0px 2px 8px rgba(0, 0, 0, 0.03)" : "none"
        }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        className="relative rounded-2xl overflow-hidden bg-[#F5F5F7]"
      >
        <input
          type={type}
          required={required}
          value={value}
          onChange={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="w-full bg-transparent p-4 focus:outline-none text-apple-text text-sm transition-all"
        />
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: focused ? 1 : 0 }}
          transition={{ duration: 0.25, ease: "easeInOut" }}
          className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary origin-center"
        />
      </motion.div>
    </div>
  );
}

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
      let errorMsg = 'Login failed';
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
    <div className="min-h-screen mesh-gradient-bg flex items-center justify-center p-6 relative">
      <motion.div 
        animate={shake ? { x: [-8, 8, -6, 6, -4, 4, 0] } : {}}
        transition={{ duration: 0.4 }}
        className="max-w-md w-full bg-white rounded-3xl p-8 md:p-10 shadow-apple-lg border border-gray-100 relative z-10"
      >
        <h2 className="text-3xl font-extrabold text-center mb-2 text-apple-text tracking-tight">
          Welcome Back
        </h2>
        <p className="text-center text-sm text-apple-subtext mb-8 font-medium">Log in to your marathon profile.</p>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-red-50 border border-red-200 text-red-500 rounded-2xl text-xs font-semibold"
          >
            {error}
          </motion.div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <CustomInput 
            label="Email Address" 
            type="email" 
            value={formData.email} 
            onChange={e => setFormData({...formData, email: e.target.value})} 
          />
          <CustomInput 
            label="Password" 
            type="password" 
            value={formData.password} 
            onChange={e => setFormData({...formData, password: e.target.value})} 
          />
          
          <motion.button 
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.97, y: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 17 }}
            disabled={loading} 
            type="submit" 
            className="w-full bg-primary text-white font-semibold py-4 rounded-2xl shadow-apple-glow hover:bg-[#6E6CD9] transition-colors duration-200 cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Logging in...' : 'Log In'}
          </motion.button>
        </form>
        
        <div className="mt-8 text-center text-xs text-apple-subtext font-semibold">
          Don't have an account?{' '}
          <button onClick={() => navigate('/register')} className="text-primary font-bold hover:underline bg-transparent border-0 cursor-pointer">
            Register
          </button>
        </div>
      </motion.div>
    </div>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { motion } from 'framer-motion';

function CustomInput({ label, value, onChange, type = "text", required = true }) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="relative mb-5">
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

function CustomSelect({ label, value, onChange, options }) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="relative mb-5">
      <label className="block text-[10px] font-bold uppercase tracking-widest text-apple-subtext mb-2">{label}</label>
      <motion.div 
        animate={{
          scale: focused ? 1.01 : 1,
          boxShadow: focused ? "0px 8px 24px rgba(0, 0, 0, 0.06), 0px 2px 8px rgba(0, 0, 0, 0.03)" : "none"
        }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        className="relative rounded-2xl overflow-hidden bg-[#F5F5F7]"
      >
        <select
          value={value}
          onChange={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="w-full bg-transparent p-4 focus:outline-none text-apple-text text-sm transition-all appearance-none cursor-pointer"
        >
          {options.map(opt => (
            <option key={opt.value} value={opt.value} className="bg-white text-apple-text">
              {opt.label}
            </option>
          ))}
        </select>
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

export default function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', password: '', role: 'participant',
    distance: '5k', tshirt_size: 'M', emergency_contact: ''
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

  return (
    <div className="min-h-screen bg-white flex relative overflow-hidden">
      
      {/* Left side: Runner Hero Photo with Indigo Overlay */}
      <div className="hidden md:block md:w-1/2 relative bg-neutral-900">
        <img 
          src="/runner_hero.png" 
          alt="Runner sprinting through modern city" 
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-[#5856D6]/40 to-transparent mix-blend-multiply"></div>
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="absolute bottom-12 left-12 right-12 z-10 text-white">
          <h1 className="text-4xl font-extrabold tracking-tight mb-3">Nexus Marathon</h1>
          <p className="text-white/90 font-medium text-sm max-w-sm leading-relaxed">
            Register today and embark on a premium sports tracking journey through the digital city.
          </p>
        </div>
      </div>

      {/* Right side: Pure White Sign Up form */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-8 md:p-16 overflow-y-auto bg-white">
        <motion.div 
          animate={shake ? { x: [-8, 8, -6, 6, -4, 4, 0] } : {}}
          transition={{ duration: 0.4 }}
          className="max-w-md w-full"
        >
          <h2 className="text-3xl font-extrabold mb-2 text-apple-text tracking-tight">
            Create Account
          </h2>
          <p className="text-sm text-apple-subtext mb-8 font-medium">Join the Nexus Marathon community today.</p>

          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 bg-red-50 border border-red-200 text-red-500 rounded-2xl text-xs font-semibold"
            >
              {error}
            </motion.div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CustomInput label="Full Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              <CustomInput label="Email Address" type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CustomInput label="Phone Number" type="tel" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
              <CustomInput label="Password" type="password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CustomSelect 
                label="Role" 
                value={formData.role} 
                onChange={e => setFormData({...formData, role: e.target.value})}
                options={[
                  { value: "participant", label: "Participant" },
                  { value: "volunteer", label: "Volunteer" }
                ]}
              />
              <CustomSelect 
                label="T-Shirt Size" 
                value={formData.tshirt_size} 
                onChange={e => setFormData({...formData, tshirt_size: e.target.value})}
                options={[
                  { value: "S", label: "Small" },
                  { value: "M", label: "Medium" },
                  { value: "L", label: "Large" },
                  { value: "XL", label: "X-Large" }
                ]}
              />
            </div>
            
            {formData.role === 'participant' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CustomSelect 
                  label="Distance" 
                  value={formData.distance} 
                  onChange={e => setFormData({...formData, distance: e.target.value})}
                  options={[
                    { value: "5k", label: "5K" },
                    { value: "10k", label: "10K" },
                    { value: "21k", label: "Half Marathon" },
                    { value: "42k", label: "Full Marathon" }
                  ]}
                />
                <CustomInput label="Emergency Contact" value={formData.emergency_contact} onChange={e => setFormData({...formData, emergency_contact: e.target.value})} />
              </div>
            )}
            
            <motion.button 
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.97, y: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 17 }}
              disabled={loading} 
              type="submit" 
              className="w-full mt-6 bg-primary text-white font-semibold py-4 rounded-2xl shadow-apple-glow hover:bg-[#6E6CD9] transition-colors duration-200 cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Processing...' : 'Complete Registration'}
            </motion.button>
          </form>
          
          <div className="mt-8 text-center text-xs text-apple-subtext font-semibold">
            Already have an account?{' '}
            <button onClick={() => navigate('/login')} className="text-primary font-bold hover:underline bg-transparent border-0 cursor-pointer">
              Log In
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

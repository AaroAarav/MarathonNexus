import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

export default function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', password: '', role: 'participant',
    distance: '5k', tshirt_size: 'M', emergency_contact: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
      setError(err.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="max-w-2xl w-full bg-white rounded-3xl shadow-xl overflow-hidden flex flex-col md:flex-row">
        <div className="w-full md:w-1/3 bg-primary p-8 text-white flex flex-col justify-center">
          <h2 className="text-3xl font-bold mb-4">Join the Race</h2>
          <p className="text-blue-100 mb-8">Sign up to participate or volunteer in the Nexus City Marathon.</p>
          <div className="mt-auto">
            <p className="text-sm">Already have an account?</p>
            <button onClick={() => navigate('/login')} className="mt-2 font-semibold hover:text-blue-200 transition">Log In</button>
          </div>
        </div>
        <div className="w-full md:w-2/3 p-8">
          <h3 className="text-2xl font-bold text-gray-800 mb-6">Create Account</h3>
          {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm">{error}</div>}
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input required type="text" className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary outline-none" 
                  value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input required type="email" className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary outline-none"
                  value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input required type="tel" className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary outline-none"
                  value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input required type="password" className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary outline-none"
                  value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <select className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary outline-none"
                  value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}>
                  <option value="participant">Participant</option>
                  <option value="volunteer">Volunteer</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">T-Shirt Size</label>
                <select className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary outline-none"
                  value={formData.tshirt_size} onChange={e => setFormData({...formData, tshirt_size: e.target.value})}>
                  <option value="S">Small</option>
                  <option value="M">Medium</option>
                  <option value="L">Large</option>
                  <option value="XL">X-Large</option>
                </select>
              </div>
            </div>
            
            {formData.role === 'participant' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Distance</label>
                  <select className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary outline-none"
                    value={formData.distance} onChange={e => setFormData({...formData, distance: e.target.value})}>
                    <option value="5k">5K</option>
                    <option value="10k">10K</option>
                    <option value="21k">Half Marathon</option>
                    <option value="42k">Full Marathon</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Emergency Contact</label>
                  <input required type="text" className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary outline-none"
                    value={formData.emergency_contact} onChange={e => setFormData({...formData, emergency_contact: e.target.value})} />
                </div>
              </div>
            )}
            
            <button disabled={loading} type="submit" className="w-full mt-6 bg-primary text-white font-bold py-3 rounded-xl hover:bg-blue-600 transition disabled:opacity-50">
              {loading ? 'Processing...' : 'Complete Registration'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

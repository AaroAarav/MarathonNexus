import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Activity } from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-dark text-light font-sans selection:bg-primary selection:text-white">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/40 to-purple-900/40 z-0"></div>
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary/30 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-10 w-72 h-72 bg-secondary/20 rounded-full blur-3xl"></div>
        
        <div className="relative z-10 container mx-auto px-6 pt-32 pb-40">
          <h1 className="text-6xl md:text-8xl font-extrabold tracking-tight mb-6 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
            Nexus City<br />Marathon 2026
          </h1>
          <p className="text-xl md:text-2xl text-gray-300 max-w-2xl mb-10 leading-relaxed">
            Push your limits in the most scenic urban marathon. Join thousands of runners in a race through the heart of the future.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 mb-16">
            <button 
              onClick={() => navigate('/register')}
              className="px-8 py-4 bg-gradient-to-r from-primary to-blue-600 rounded-full font-bold text-lg hover:shadow-lg hover:shadow-primary/50 transition-all duration-300 transform hover:-translate-y-1"
            >
              Register Now
            </button>
            <button 
              onClick={() => navigate('/login')}
              className="px-8 py-4 glass-panel rounded-full font-bold text-lg hover:bg-white/10 transition-all duration-300"
            >
              Participant Login
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl">
            <div className="glass-panel p-6 flex items-center gap-4">
              <div className="p-3 bg-primary/20 rounded-xl text-primary"><Calendar size={24} /></div>
              <div><p className="text-sm text-gray-400">Date</p><p className="font-semibold text-lg">October 15, 2026</p></div>
            </div>
            <div className="glass-panel p-6 flex items-center gap-4">
              <div className="p-3 bg-secondary/20 rounded-xl text-secondary"><MapPin size={24} /></div>
              <div><p className="text-sm text-gray-400">Location</p><p className="font-semibold text-lg">Nexus City Center</p></div>
            </div>
            <div className="glass-panel p-6 flex items-center gap-4">
              <div className="p-3 bg-purple-500/20 rounded-xl text-purple-400"><Activity size={24} /></div>
              <div><p className="text-sm text-gray-400">Distances</p><p className="font-semibold text-lg">5K, 10K, Half, Full</p></div>
            </div>
          </div>
        </div>
      </div>

      {/* Sponsors */}
      <div className="py-20 bg-black/40">
        <div className="container mx-auto px-6 text-center">
          <h3 className="text-2xl font-bold mb-12 text-gray-400">Supported by Industry Leaders</h3>
          <div className="flex flex-wrap justify-center gap-12 opacity-60">
            {['Acme Corp', 'Globex', 'Soylent', 'Initech', 'Umbrella'].map(sponsor => (
              <div key={sponsor} className="text-2xl font-bold tracking-widest uppercase">{sponsor}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

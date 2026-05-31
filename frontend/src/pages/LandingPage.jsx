import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Calendar, 
  MapPin, 
  Activity, 
  ChevronDown, 
  Award, 
  Users, 
  QrCode, 
  Shield, 
  CheckCircle, 
  ArrowRight, 
  Laptop, 
  Smartphone,
  Play,
  RefreshCw
} from 'lucide-react';
import { useStore } from '../store';
import { api } from '../api';
import { motion, AnimatePresence } from 'framer-motion';

const PREDEFINED_FAQS = [
  {
    q: "What time does the marathon start?",
    a: "The main marathon event starts at 6:00 AM. We recommend arriving at least 45 minutes prior for warm-ups and BIB checks."
  },
  {
    q: "Where can I collect my BIB number?",
    a: "You can collect your BIB number from the registration desk at the City Center on the eve of the race between 9 AM and 6 PM."
  },
  {
    q: "Is there a time limit for the Full Marathon?",
    a: "Yes, the cut-off time for the Full Marathon (42K) is 6 hours and 30 minutes."
  },
  {
    q: "Will there be hydration stations?",
    a: "Yes, water, electrolyte drinks, and medical support stations are placed every 2.5 kilometers along the route."
  }
];

const SPONSORS_TIERS = [
  {
    name: "Diamond Sponsors",
    class: "border-primary/20 bg-white shadow-apple-sm text-primary",
    sponsors: ["Acme Corp", "Globex"]
  },
  {
    name: "Gold Sponsors",
    class: "border-yellow-500/10 bg-white/80 shadow-apple-sm text-yellow-600/90",
    sponsors: ["Soylent", "Initech"]
  },
  {
    name: "Silver Sponsors",
    class: "border-gray-200/50 bg-white/60 text-muted",
    sponsors: ["Umbrella", "Hooli", "Veerdy"]
  }
];

const SIMULATOR_STAGES = [
  {
    status: "registered",
    title: "Registered",
    desc: "Profile created. Database indexes map the runner records. Welcome email sent via Celery worker.",
    color: "from-blue-500 to-indigo-500",
    icon: <Users size={22} />
  },
  {
    status: "approved",
    title: "Approved",
    desc: "Organizer reviews safety profiles and grants race approval. Status streams live via WebSockets.",
    color: "from-indigo-500 to-purple-500",
    icon: <Shield size={22} />
  },
  {
    status: "confirmed",
    title: "Confirmed",
    desc: "Runner enters emergency contacts, requests t-shirt size, and claims official bib number.",
    color: "from-purple-500 to-pink-500",
    icon: <CheckCircle size={22} />
  },
  {
    status: "bib_collected",
    title: "Bib Collected",
    desc: "Volunteer scans QR code. Scan queue buffers locally offline and syncs automatically when online.",
    color: "from-pink-500 to-orange-500",
    icon: <QrCode size={22} />
  },
  {
    status: "certified",
    title: "Certified",
    desc: "Finish line crossed. Celery parses finish times and WeasyPrint renders premium HTML finisher certificate.",
    color: "from-orange-500 to-emerald-500",
    icon: <Award size={22} />
  }
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 30, scale: 0.98 },
  visible: { 
    opacity: 1, 
    y: 0, 
    scale: 1,
    transition: { type: "spring", stiffness: 220, damping: 20 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 300, damping: 24 }
  }
};

export default function LandingPage() {
  const navigate = useNavigate();
  const user = useStore((state) => state.user);
  const logout = useStore((state) => state.logout);
  const [event, setEvent] = useState(null);
  const [activeFaq, setActiveFaq] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [simStage, setSimStage] = useState(0);

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const res = await api.get('/events/1');
        setEvent(res.data);
      } catch (err) {
        console.error("Error fetching event details:", err);
      }
    };
    fetchEvent();

    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return 'October 15, 2026';
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    } catch {
      return dateString;
    }
  };

  const getFaqs = () => {
    if (event && event.faq && event.faq.length > 0) {
      return event.faq;
    }
    return PREDEFINED_FAQS;
  };

  const getDashboardAction = () => {
    if (!user) return { label: 'Register', path: '/register' };
    if (user.role === 'organizer') return { label: 'Admin Command Center', path: '/organizer/dashboard' };
    if (user.role === 'volunteer') return { label: 'Volunteer App', path: '/volunteer/tasks' };
    return { label: 'My Runner Status', path: '/status' };
  };

  const dashboardAction = getDashboardAction();

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] overflow-x-hidden relative">
      
      {/* Floating "Vision Pro" Navigation Bar */}
      <motion.nav
        initial={{ y: -50, opacity: 0, x: '-50%' }}
        animate={{ y: 0, opacity: 1, x: '-50%' }}
        className={`fixed top-5 left-1/2 z-50 w-[92%] max-w-5xl rounded-full border flex items-center justify-between transition-all duration-300 ${
          scrolled 
            ? 'py-2 px-6 bg-white/85 backdrop-blur-2xl border-white/40 shadow-apple-md scale-[0.98]' 
            : 'py-4 px-8 bg-white/55 backdrop-blur-lg border-white/60 shadow-apple-sm'
        }`}
      >
        <Link to="/" className="flex items-center gap-1.5 font-extrabold text-lg tracking-tight text-[#1D1D1F] cursor-pointer">
          MARATHON<span className="text-[#5856D6]">NEXUS</span>
        </Link>

        <div className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#86868B]">
          <a href="#solutions" className="hover:text-[#1D1D1F] transition-colors">Solutions</a>
          <a href="#simulator" className="hover:text-[#1D1D1F] transition-colors">Live Simulator</a>
          <a href="#sponsors" className="hover:text-[#1D1D1F] transition-colors">Sponsors</a>
          <a href="#faqs" className="hover:text-[#1D1D1F] transition-colors">FAQs</a>
        </div>

        <div className="flex items-center gap-3">
          {!user ? (
            <>
              <Link to="/login" className="text-sm font-semibold text-[#1D1D1F] hover:text-[#5856D6] transition-colors cursor-pointer px-3 py-1.5">
                Sign In
              </Link>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate('/register')}
                className="bg-[#5856D6] hover:bg-[#6E6CD9] text-white px-4 py-2 rounded-full text-xs font-semibold shadow-apple-glow cursor-pointer transition-colors"
              >
                Get Started
              </motion.button>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate(dashboardAction.path)}
                className="bg-[#1D1D1F] text-white hover:bg-black px-4 py-2 rounded-full text-xs font-semibold shadow-apple-sm cursor-pointer transition-colors"
              >
                {dashboardAction.label}
              </motion.button>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="text-xs font-bold text-[#FF3B30] hover:text-[#FF453A] transition-colors cursor-pointer px-2 py-1"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </motion.nav>

      {/* Cinematic Hero Section */}
      <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-black">
        
        {/* 1. The Athletic Background Image */}
        <motion.div 
          initial={{ scale: 1.1 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          className="absolute inset-0 z-0"
        >
          <img 
            src="https://images.unsplash.com/photo-1513593771513-7b58b6c4af38?q=80&w=2670&auto=format&fit=crop" 
            alt="Runners at marathon start line" 
            className="w-full h-full object-cover"
          />
        </motion.div>

        {/* 2. The Apple-Style Gradient Overlay (Crucial for text readability) */}
        <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#F5F5F7] via-black/40 to-black/35"></div>
        <div className="absolute inset-0 z-10 bg-gradient-to-r from-black/50 to-transparent"></div>

        {/* 3. The Content */}
        <div className="relative z-20 w-full max-w-5xl mx-auto px-6 pt-24">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <h1 className="text-6xl sm:text-8xl lg:text-9xl font-bold text-white tracking-tighter leading-none mb-6">
              Race Day.<br/>
              <span className="text-[#5856D6]">Reimagined.</span>
            </h1>

            <p className="text-xl sm:text-2xl text-gray-300 max-w-xl mb-10 font-light">
              The ultimate platform to plan, execute, and experience marathons.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 mb-16">
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => navigate(user ? (user.role === 'organizer' ? '/organizer/dashboard' : '/status') : '/register')}
                className="px-8 py-4 bg-[#5856D6] text-white text-lg font-medium rounded-full shadow-apple-glow hover:shadow-lg transition-shadow cursor-pointer"
              >
                Launch Your Event
              </motion.button>
              
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => navigate(user ? '/status' : '/register')}
                className="px-8 py-4 bg-white/10 backdrop-blur-md text-white text-lg font-medium rounded-full border border-white/20 hover:bg-white/20 transition-colors cursor-pointer"
              >
                Register as Athlete
              </motion.button>
            </div>

            {/* Floating White Info Bar */}
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-white/80 backdrop-blur-md shadow-apple-sm border border-white/60">
                <Calendar size={18} className="text-[#5856D6]" />
                <div className="text-left">
                  <p className="text-[9px] font-extrabold text-[#86868B] uppercase tracking-wider">Date</p>
                  <p className="text-xs font-semibold text-[#1D1D1F]">{formatDate(event?.date)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-white/80 backdrop-blur-md shadow-apple-sm border border-white/60">
                <MapPin size={18} className="text-[#FF2D55]" />
                <div className="text-left">
                  <p className="text-[9px] font-extrabold text-[#86868B] uppercase tracking-wider">Location</p>
                  <p className="text-xs font-semibold text-[#1D1D1F]">{event?.location || "City Center"}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-white/80 backdrop-blur-md shadow-apple-sm border border-white/60">
                <Activity size={18} className="text-[#34C759]" />
                <div className="text-left">
                  <p className="text-[9px] font-extrabold text-[#86868B] uppercase tracking-wider">Distances</p>
                  <p className="text-xs font-semibold text-[#1D1D1F]">
                    {event?.distances ? event.distances.map(d => d.toUpperCase()).join(', ') : "5K, 10K, Half, Full"}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Solutions Grid Section */}
      <section id="solutions" className="bg-[#F5F5F7] py-24 px-6 sm:px-12">
        <div className="max-w-5xl mx-auto">
          
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl sm:text-6xl font-semibold text-[#1D1D1F] tracking-tight mb-16"
          >
            Solutions for every role.
          </motion.h2>

          <motion.div 
            initial="hidden"
            animate="visible"
            variants={containerVariants}
            className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[450px]"
          >
            
            {/* Card 1: Event Organizers (Large Feature) */}
            <motion.div 
              variants={cardVariants}
              whileHover={{ scale: 1.02 }}
              onClick={() => navigate(user ? (user.role === 'organizer' ? '/organizer/dashboard' : '/status') : '/register')}
              className="md:col-span-2 relative rounded-3xl overflow-hidden cursor-pointer group"
            >
              <img 
                src="https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=2670&auto=format&fit=crop" 
                alt="Event Organizers planning" 
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
              
              <div className="absolute bottom-8 left-8 right-8 text-white z-10">
                <h3 className="text-4xl font-bold mb-3">Event Organizers</h3>
                <p className="text-lg text-gray-300 max-w-md">Powerful tools to manage registrations, assign BIBs, and track every runner in real-time.</p>
              </div>
            </motion.div>

            {/* Card 2: Timers & Volunteers (Tall) */}
            <motion.div 
              variants={cardVariants}
              whileHover={{ scale: 1.02 }}
              onClick={() => navigate(user ? '/volunteer/tasks' : '/register')}
              className="relative rounded-3xl overflow-hidden cursor-pointer group"
            >
              <img 
                src="https://images.unsplash.com/photo-1517649763962-0c623066013b?q=80&w=2670&auto=format&fit=crop" 
                alt="Volunteer scanning QR" 
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
              
              <div className="absolute bottom-8 left-8 right-8 text-white z-10">
                <h3 className="text-4xl font-bold mb-3">Timers & Volunteers</h3>
                <p className="text-lg text-gray-300">Seamless QR scanning for instant status updates.</p>
              </div>
            </motion.div>

            {/* Card 3: Athletes (Wide) */}
            <motion.div 
              variants={cardVariants}
              whileHover={{ scale: 1.02 }}
              onClick={() => navigate(user ? '/status' : '/register')}
              className="md:col-span-3 relative rounded-3xl overflow-hidden cursor-pointer group"
            >
              <img 
                src="https://images.unsplash.com/photo-1513593771513-7b58b6c4af38?q=80&w=2670&auto=format&fit=crop" 
                alt="Runner crossing finish line" 
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
              
              <div className="absolute bottom-8 left-8 right-8 text-white z-10 flex flex-col md:flex-row md:items-end md:justify-between">
                <div>
                  <h3 className="text-4xl font-bold mb-3">The Athlete Experience</h3>
                  <p className="text-lg text-gray-300 max-w-lg">From registration to the finish line. Watch your status update live and download your premium certificate.</p>
                </div>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(user ? '/status' : '/register');
                  }}
                  className="mt-6 md:mt-0 px-8 py-4 bg-[#5856D6] text-white text-lg font-medium rounded-full shadow-apple-glow hover:shadow-lg transition-shadow w-fit cursor-pointer"
                >
                  See Live Tracker
                </button>
              </div>
            </motion.div>

          </motion.div>
        </div>
      </section>

      {/* Interactive Race Simulator Section */}
      <section id="simulator" className="max-w-5xl mx-auto px-6 py-24">
        <div className="text-center">
          <h2 className="text-5xl font-semibold text-[#1D1D1F] tracking-tight mb-4">
            Interactive Race Simulator
          </h2>
          <p className="text-[#86868B] text-xl mb-16">
            Experience the runner's journey from registration to certification.
          </p>

          {/* The Timeline */}
          <div className="flex items-center justify-between mb-12 relative px-4">
            {/* Background Line */}
            <div className="absolute top-1/2 left-0 w-full h-1 bg-[#E8E8ED] rounded-full -translate-y-1/2 z-0"></div>
            
            {/* Active Progress Line */}
            <motion.div 
              className="absolute top-1/2 left-0 h-1 bg-[#5856D6] rounded-full -translate-y-1/2 z-10"
              initial={{ width: '0%' }}
              animate={{ width: `${(simStage / 4) * 100}%` }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            />

            {/* Step Nodes */}
            {SIMULATOR_STAGES.map((step, idx) => (
              <motion.button 
                key={step.status}
                onClick={() => setSimStage(idx)}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                className={`relative z-20 w-16 h-16 rounded-full flex items-center justify-center text-2xl shadow-apple-md cursor-pointer transition-colors duration-300 ${
                  simStage >= idx ? 'bg-[#5856D6] text-white' : 'bg-white text-[#86868B] border-2 border-gray-200/50'
                }`}
              >
                {step.icon}
              </motion.button>
            ))}
          </div>

          {/* Animated Detail Card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={simStage}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 200, damping: 20 }}
              className="bg-white/60 backdrop-blur-xl border border-white/50 p-10 rounded-3xl shadow-apple-lg text-left relative overflow-hidden"
            >
              {/* Decorative gradient corner */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-indigo-50/10 to-transparent rounded-full pointer-events-none"></div>

              <div className="flex items-center gap-3 mb-4">
                <span className={`px-2.5 py-1 rounded-lg text-[9px] font-extrabold uppercase tracking-wide text-white bg-gradient-to-r ${SIMULATOR_STAGES[simStage].color}`}>
                  Stage {simStage + 1}
                </span>
                <h3 className="text-3xl font-bold text-[#5856D6]">
                  {SIMULATOR_STAGES[simStage].title}
                </h3>
              </div>
              <p className="text-xl text-[#1D1D1F] leading-relaxed">{SIMULATOR_STAGES[simStage].desc}</p>
              
              <div className="mt-8 pt-6 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <button 
                  onClick={() => setSimStage((prev) => (prev + 1) % SIMULATOR_STAGES.length)}
                  className="px-8 py-3.5 bg-[#5856D6] text-white font-medium rounded-full shadow-apple-glow hover:shadow-lg transition-shadow cursor-pointer w-fit text-sm"
                >
                  Trigger Next Step
                </button>
                <div className="flex items-center gap-1.5 text-[#34C759] font-bold text-xs">
                  <CheckCircle size={14} />
                  <span>FastAPI Router Online</span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Premium Sponsors Wall Section */}
      <section id="sponsors" className="relative py-24 px-6 overflow-hidden bg-white border-t border-gray-200/50">
        {/* 1. THE ATMOSPHERIC BACKGROUND IMAGE */}
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1513593771513-7b58b6c4af38?q=80&w=2670&auto=format&fit=crop" 
            alt="Marathon crowd" 
            className="w-full h-full object-cover opacity-[0.06] select-none pointer-events-none"
          />
        </div>

        {/* 2. THE CONTENT */}
        <div className="relative z-10 max-w-5xl mx-auto">
          <h2 className="text-5xl font-semibold text-[#1D1D1F] tracking-tight mb-16 text-center">
            Supported by Industry Leaders
          </h2>

          {/* Diamond Tier */}
          <div className="mb-12">
            <h3 className="text-xs font-semibold text-[#86868B] uppercase tracking-widest mb-6 text-center">Diamond Partners</h3>
            <div className="grid grid-cols-2 gap-6 max-w-4xl mx-auto">
              {['ACME CORP', 'GLOBEX'].map(name => (
                <motion.div 
                  key={name}
                  whileHover={{ scale: 1.05, y: -5 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                  className="bg-white/70 backdrop-blur-xl border border-white/50 rounded-2xl p-8 flex items-center justify-center shadow-apple-sm hover:shadow-apple-lg transition-all cursor-pointer h-36"
                >
                  <span className="font-bold tracking-widest text-3xl text-[#5856D6]">
                    {name}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Gold Tier */}
          <div className="mb-12">
            <h3 className="text-xs font-semibold text-[#86868B] uppercase tracking-widest mb-6 text-center">Gold Sponsors</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-5xl mx-auto">
              {['SOYLENT', 'INITECH'].map(name => (
                <motion.div 
                  key={name}
                  whileHover={{ scale: 1.05, y: -5 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                  className="bg-white/70 backdrop-blur-xl border border-white/50 rounded-2xl p-8 flex items-center justify-center shadow-apple-sm hover:shadow-apple-lg transition-all cursor-pointer h-28"
                >
                  <span className="font-bold tracking-widest text-xl text-[#86868B] hover:text-[#1D1D1F] transition-colors">
                    {name}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Silver Tier */}
          <div>
            <h3 className="text-xs font-semibold text-[#86868B] uppercase tracking-widest mb-6 text-center">Silver Sponsors</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-5xl mx-auto">
              {['UMBRELLA', 'HOOLI', 'VEERDY'].map(name => (
                <motion.div 
                  key={name}
                  whileHover={{ scale: 1.05, y: -5 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                  className="bg-white/70 backdrop-blur-xl border border-white/50 rounded-2xl p-8 flex items-center justify-center shadow-apple-sm hover:shadow-apple-lg transition-all cursor-pointer h-28"
                >
                  <span className="font-bold tracking-widest text-xl text-[#86868B] hover:text-[#1D1D1F] transition-colors">
                    {name}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faqs" className="relative py-24 px-6 overflow-hidden bg-[#F5F5F7]">
        {/* 1. THE ATMOSPHERIC BACKGROUND IMAGE */}
        <div className="absolute bottom-0 right-0 w-2/3 h-2/3 z-0 pointer-events-none select-none">
          <img 
            src="https://images.unsplash.com/photo-1552674605-db6ffd4facb5?q=80&w=2670&auto=format&fit=crop" 
            alt="Runners on road" 
            className="w-full h-full object-cover opacity-[0.05]"
            style={{
              maskImage: 'linear-gradient(to top left, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)',
              WebkitMaskImage: 'linear-gradient(to top left, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)'
            }}
          />
        </div>

        {/* 2. THE CONTENT */}
        <div className="relative z-10 max-w-3xl mx-auto">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <h2 className="text-5xl font-semibold text-[#1D1D1F] tracking-tight mb-16 text-center">
              Frequently Asked Questions
            </h2>
            
            <div className="space-y-4">
              {getFaqs().map((faq, index) => {
                const isOpen = activeFaq === index;
                return (
                  <motion.div 
                    key={index}
                    layout
                    className="bg-white/60 backdrop-blur-xl border border-white/50 rounded-2xl overflow-hidden shadow-apple-sm"
                  >
                    <motion.button 
                      onClick={() => setActiveFaq(isOpen ? null : index)}
                      className="w-full flex items-center justify-between p-6 text-left focus:outline-none cursor-pointer"
                      whileTap={{ scale: 0.995 }}
                    >
                      <span className="text-xl font-medium text-[#1D1D1F]">{faq.q || faq.question}</span>
                      <motion.div
                        animate={{ rotate: isOpen ? 45 : 0 }}
                        transition={{ duration: 0.2 }}
                        className="text-[#5856D6] text-2xl leading-none ml-4"
                      >
                        +
                      </motion.div>
                    </motion.button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                          className="overflow-hidden"
                        >
                          <div className="px-6 pb-6 text-lg text-[#86868B] border-t border-gray-200/50 pt-4 leading-relaxed">
                            {faq.a || faq.answer}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}

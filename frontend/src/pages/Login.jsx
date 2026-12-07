import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import headerImage from '../images/Header1.jpg';
import logoImage from '../images/Logo Image.png';

const Login = () => {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  const [email, setEmail] = useState('admin@printingpress.com');
  const [password, setPassword] = useState('Admin@123');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showDemoCredentials, setShowDemoCredentials] = useState(false);
  const [headerHeight, setHeaderHeight] = useState('auto');
  const headerRef = useRef(null);

  // JavaScript function to adjust header image with browser window size
  useEffect(() => {
    const adjustHeaderHeight = () => {
      if (headerRef.current && headerRef.current.complete) {
        // Calculate height based on image aspect ratio and window width
        const img = headerRef.current;
        const windowWidth = window.innerWidth;
        const imageAspectRatio = img.naturalWidth / img.naturalHeight;
        
        // Calculate height to maintain aspect ratio without cropping
        const calculatedHeight = windowWidth / imageAspectRatio;
        
        // Set minimum and maximum height constraints
        const minHeight = Math.min(calculatedHeight, window.innerHeight * 0.6);
        const maxHeight = Math.max(calculatedHeight, 200);
        
        setHeaderHeight(`${Math.min(maxHeight, Math.max(minHeight, calculatedHeight))}px`);
      }
    };

    const handleImageLoad = () => {
      adjustHeaderHeight();
    };

    const handleResize = () => {
      adjustHeaderHeight();
    };

    // Set up event listeners
    window.addEventListener('resize', handleResize);
    if (headerRef.current) {
      if (headerRef.current.complete) {
        adjustHeaderHeight();
      } else {
        headerRef.current.addEventListener('load', handleImageLoad);
      }
    }

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      if (headerRef.current) {
        headerRef.current.removeEventListener('load', handleImageLoad);
      }
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative" style={{
      background: `
        linear-gradient(135deg, 
          #f5e6d3 0%, 
          #e8d4b0 25%, 
          #dcc29a 50%, 
          #d4b896 75%, 
          #c9a87c 100%
        ),
        repeating-linear-gradient(
          90deg,
          rgba(139, 90, 43, 0.03) 0px,
          rgba(139, 90, 43, 0.03) 2px,
          transparent 2px,
          transparent 4px
        ),
        repeating-linear-gradient(
          0deg,
          rgba(139, 90, 43, 0.03) 0px,
          rgba(139, 90, 43, 0.03) 2px,
          transparent 2px,
          transparent 4px
        )
      `,
      backgroundSize: 'cover, 20px 20px, 20px 20px',
      backgroundAttachment: 'fixed, scroll, scroll'
    }}>
      {/* Subtle wood texture overlay */}
      <div className="absolute inset-0 opacity-30" style={{
        backgroundImage: `
          repeating-linear-gradient(
            45deg,
            rgba(160, 110, 60, 0.1) 0px,
            rgba(160, 110, 60, 0.1) 1px,
            transparent 1px,
            transparent 10px
          ),
          repeating-linear-gradient(
            -45deg,
            rgba(180, 130, 80, 0.08) 0px,
            rgba(180, 130, 80, 0.08) 1px,
            transparent 1px,
            transparent 10px
          )
        `,
        backgroundSize: '20px 20px, 25px 25px'
      }}></div>
      {/* Header Image Section with JavaScript-adjusted height */}
      <div 
        ref={headerRef}
        className="w-full relative overflow-hidden"
        style={{ height: headerHeight }}
      >
        <img 
          src={headerImage} 
          alt="Header Background" 
          className="w-full h-full object-contain"
          style={{ 
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center'
          }}
        />
        {/* Subtle overlay for text contrast if needed */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
      </div>

      {/* Login Form Section with higher z-index */}
      <div className="relative z-50 flex items-center justify-center px-4 py-12 -mt-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          {/* Transparent glass morphism login box with warm wood tones */}
          <div className="backdrop-blur-xl bg-white/20 dark:bg-black/30 rounded-3xl shadow-2xl border border-white/30 pb-8 px-8" style={{
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.25), rgba(255, 248, 240, 0.15))',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.3)',
            boxShadow: '0 8px 32px rgba(139, 90, 43, 0.15), 0 2px 8px rgba(139, 90, 43, 0.1)'
          }}>
            {/* Logo */}
            <div className="flex justify-center mb-6">
              <motion.img
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                src={logoImage} 
                alt="Company Logo" 
                className="object-contain"
                style={{ 
                  width: '250px',
                  height: 'auto'
                }}
              />
            </div>

            
            {/* Error message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 p-4 bg-red-500/20 backdrop-blur-sm border border-red-500/30 rounded-2xl"
              >
                <p className="text-sm text-red-200">{error}</p>
              </motion.div>
            )}

            {/* Login form */}
            <motion.form
              onSubmit={handleSubmit}
              className="space-y-5"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              {/* Email input with icon */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail size={20} className="text-slate-600" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@printingpress.com"
                  disabled={isLoading}
                  className="w-full pl-12 pr-4 py-4 backdrop-blur-sm border border-white/30 rounded-2xl text-slate-800 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.7), rgba(255, 248, 240, 0.5))',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)'
                  }}
                />
              </div>

              {/* Password input with show/hide toggle */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock size={20} className="text-slate-600" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  disabled={isLoading}
                  className="w-full pl-12 pr-12 py-4 backdrop-blur-sm border border-white/30 rounded-2xl text-slate-800 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.7), rgba(255, 248, 240, 0.5))',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center"
                  disabled={isLoading}
                >
                  {showPassword ? (
                    <EyeOff size={20} className="text-slate-600 hover:text-slate-800 transition-colors" />
                  ) : (
                    <Eye size={20} className="text-slate-600 hover:text-slate-800 transition-colors" />
                  )}
                </button>
              </div>

              {/* Submit button */}
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full py-4 bg-gradient-to-r from-primary-500 to-primary-700 hover:from-primary-600 hover:to-primary-800 text-white font-semibold rounded-2xl shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isLoading}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Signing in...
                  </span>
                ) : (
                  'Sign In'
                )}
              </Button>
            </motion.form>

            {/* Demo credentials toggle */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="text-center"
            >
              <button
                type="button"
                onClick={() => setShowDemoCredentials(!showDemoCredentials)}
                className="text-xs text-slate-600 hover:text-slate-800 transition-colors underline"
              >
                {showDemoCredentials ? 'Hide' : 'Show'} Demo Credentials
              </button>
              
              {showDemoCredentials && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3 p-3 backdrop-blur-sm border border-white/30 rounded-xl"
                  style={{
                    background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.4), rgba(255, 248, 240, 0.2))',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)'
                  }}
                >
                  <p className="text-xs text-slate-700 mb-1 font-medium">Demo Credentials:</p>
                  <div className="space-y-1">
                    <p className="text-xs text-slate-600">Email: admin@printingpress.com</p>
                    <p className="text-xs text-slate-600">Password: Admin@123</p>
                  </div>
                </motion.div>
              )}
            </motion.div>
          </div>

          {/* Footer */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-center text-sm text-slate-600 mt-8"
          >
            Zain Khusnood Printers © 2024
          </motion.p>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;

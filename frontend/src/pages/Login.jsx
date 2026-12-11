import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import Button from '../components/ui/Button';
import headerImage from '../images/Header1.jpg';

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
        const img = headerRef.current;
        const windowWidth = window.innerWidth;
        const imageAspectRatio = img.naturalWidth / img.naturalHeight;
        const calculatedHeight = windowWidth / imageAspectRatio;
        const minHeight = Math.min(calculatedHeight, window.innerHeight * 0.45);
        const maxHeight = Math.max(calculatedHeight, 160);
        setHeaderHeight(`${Math.min(maxHeight, Math.max(minHeight, calculatedHeight))}px`);
      }
    };

    const handleImageLoad = () => adjustHeaderHeight();
    const handleResize = () => adjustHeaderHeight();

    window.addEventListener('resize', handleResize);
    if (headerRef.current) {
      if (headerRef.current.complete) {
        adjustHeaderHeight();
      } else {
        headerRef.current.addEventListener('load', handleImageLoad);
      }
    }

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
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Branded banner */}
      <div
        ref={headerRef}
        className="w-full relative overflow-hidden shrink-0"
        style={{ height: headerHeight }}
      >
        <img
          src={headerImage}
          alt="Header Background"
          className="w-full h-full object-cover"
        />
      </div>

      {/* Sign-in card */}
      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-8"
        >
          {/* Heading */}
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-slate-900">Sign in to your account</h1>
            <p className="text-sm text-slate-500 mt-2">
              Manage customers, jobs, invoicing and production in one place.
            </p>
          </div>

          {/* Error message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg"
            >
              <p className="text-sm text-red-700">{error}</p>
            </motion.div>
          )}

          {/* Login form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold tracking-wide text-slate-500 uppercase mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Mail size={18} className="text-slate-400" />
                </div>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  disabled={isLoading}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold tracking-wide text-slate-500 uppercase mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock size={18} className="text-slate-400" />
                </div>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  disabled={isLoading}
                  className="w-full pl-11 pr-11 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center"
                  disabled={isLoading}
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff size={18} className="text-slate-400 hover:text-slate-600 transition-colors" />
                  ) : (
                    <Eye size={18} className="text-slate-400 hover:text-slate-600 transition-colors" />
                  )}
                </button>
              </div>
            </div>

            {/* Submit button */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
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
                <>
                  Sign In
                  <ArrowRight size={18} />
                </>
              )}
            </Button>
          </form>

          {/* Demo credentials toggle */}
          <div className="text-center mt-6">
            <button
              type="button"
              onClick={() => setShowDemoCredentials(!showDemoCredentials)}
              className="text-xs font-medium text-primary-600 hover:text-primary-700 transition-colors"
            >
              {showDemoCredentials ? 'Hide' : 'Show'} Demo Credentials
            </button>

            {showDemoCredentials && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-left"
              >
                <p className="text-xs text-slate-700 mb-1 font-medium">Demo Credentials:</p>
                <div className="space-y-1">
                  <p className="text-xs text-slate-500">Email: admin@printingpress.com</p>
                  <p className="text-xs text-slate-500">Password: Admin@123</p>
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>

      <p className="text-center text-xs text-slate-400 pb-6">
        Zain Khusnood Printers &copy; {new Date().getFullYear()}
      </p>
    </div>
  );
};

export default Login;

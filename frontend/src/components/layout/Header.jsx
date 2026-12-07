import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Moon, Sun, User, ChevronDown, LogOut, Wifi } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import logoImage from '../../images/Logo Image.png';

const Header = ({ isDark, setIsDark }) => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isHotspotOpen, setIsHotspotOpen] = useState(false);
  const [hotspotLoading, setHotspotLoading] = useState(false);
  const [hotspotUrls, setHotspotUrls] = useState([]);
  const [hotspotError, setHotspotError] = useState('');

  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = () => {
    setIsProfileOpen(false);
    logout();
    navigate('/login');
  };

  const openMobileHotspot = async () => {
    setIsProfileOpen(false);
    setHotspotError('');
    setHotspotUrls([]);
    setIsHotspotOpen(true);

    try {
      setHotspotLoading(true);
      const res = await fetch('/api/system/mobile-link');
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Failed to generate mobile link');
      }
      setHotspotUrls(Array.isArray(json?.data?.urls) ? json.data.urls : []);
    } catch (e) {
      setHotspotError(e?.message || 'Failed to generate mobile link');
    } finally {
      setHotspotLoading(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
      <div className="h-16 pl-20 pr-6 lg:px-6 flex items-center justify-between">
        {/* Left side - Logo */}
        <div className="flex items-center gap-3">
          <img 
            src={logoImage} 
            alt="Zain Khusnood Printers" 
            className="w-[100px] h-auto"
          />
          <div className="hidden sm:block">
            <h1 className="text-lg font-bold" style={{ color: 'rgb(0, 123, 128)' }}>Zain Khusnood</h1>
            <p className="text-xs" style={{ color: 'rgb(0, 123, 128)' }}>Printers</p>
          </div>
        </div>

        {/* Right side - Theme toggle and profile */}
        <div className="flex items-center gap-4">
          {/* Theme toggle */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsDark(!isDark)}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors duration-200"
          >
            {isDark ? (
              <Sun size={20} className="text-amber-500" />
            ) : (
              <Moon size={20} className="text-slate-600" />
            )}
          </motion.button>

          {/* Profile menu */}
          <div className="relative">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors duration-200"
            >
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <User size={16} className="text-white" />
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                  {user?.role}
                </p>
              </div>
              <ChevronDown
                size={16}
                className={`transition-transform duration-200 ${isProfileOpen ? 'rotate-180' : ''}`}
              />
            </motion.button>

            {/* Profile dropdown */}
            <AnimatePresence>
              {isProfileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 shadow-lg"
                >
                  <div className="p-4 border-b border-slate-200 dark:border-slate-700">
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {user?.email}
                    </p>
                  </div>

                  <div className="py-2">
                    <button
                      type="button"
                      onClick={openMobileHotspot}
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      <Wifi size={16} />
                      Mobile Hotspot
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      <LogOut size={16} />
                      Logout
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isHotspotOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setIsHotspotOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div>
                  <div className="text-base font-semibold text-slate-900 dark:text-white">Mobile Hotspot</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Open this app on your phone (same WiFi)</div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsHotspotOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Close
                </button>
              </div>

              <div className="p-5 space-y-3">
                <div className="text-sm text-slate-700 dark:text-slate-200">
                  1) Make sure your mobile and PC are on the same WiFi network.
                  <br />
                  2) Open any one link below in your mobile browser.
                  <br />
                  3) If it doesn’t open, allow port 5000 in Windows Firewall.
                </div>

                {hotspotLoading && (
                  <div className="text-sm text-slate-600 dark:text-slate-300">Generating link...</div>
                )}

                {!!hotspotError && (
                  <div className="text-sm text-red-600">{hotspotError}</div>
                )}

                {!hotspotLoading && !hotspotError && hotspotUrls.length === 0 && (
                  <div className="text-sm text-slate-600 dark:text-slate-300">No network address found.</div>
                )}

                <div className="space-y-2">
                  {hotspotUrls.map((u) => (
                    <div key={u} className="flex items-center gap-2">
                      <input
                        readOnly
                        value={u}
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            navigator.clipboard.writeText(u);
                          } catch (e) {
                            // Ignore
                          }
                        }}
                        className="px-3 py-2 rounded-lg text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                      >
                        Copy
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Header;

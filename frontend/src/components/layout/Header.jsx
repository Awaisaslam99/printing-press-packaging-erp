
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Moon, Sun, User, ChevronDown, LogOut, Wifi } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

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
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#172B3A]/95 backdrop-blur-xl border-b border-[#DCE8EC] dark:border-[#304957] shadow-sm transition-colors duration-300">
      <div className="h-16 pl-20 pr-4 sm:pr-6 lg:px-6 flex items-center justify-between">
        <div className="flex items-center min-w-0">
          <h1 className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap text-[#008B8B] dark:text-[#5DD6CA]">
            Zain Khusnood Printers
          </h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <motion.button
            type="button"
            whileHover={{ scale: 1.08, rotate: 8 }}
            whileTap={{ scale: 0.92 }}
            onClick={() => setIsDark(!isDark)}
            className="relative p-2.5 rounded-xl border border-transparent hover:border-[#D6E7E8] dark:hover:border-[#365564] bg-transparent hover:bg-[#EAF5F4] dark:bg-[#203846] dark:text-[#D9EEEE] text-[#31556A] transition-all duration-200"
            aria-label="Toggle theme"
          >
            <AnimatePresence mode="wait" initial={false}>
              {isDark ? (
                <motion.span
                  key="sun"
                  initial={{ opacity: 0, rotate: -45, scale: 0.7 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 45, scale: 0.7 }}
                  transition={{ duration: 0.18 }}
                  className="block"
                >
                  <Sun size={20} className="text-amber-400" />
                </motion.span>
              ) : (
                <motion.span
                  key="moon"
                  initial={{ opacity: 0, rotate: 45, scale: 0.7 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: -45, scale: 0.7 }}
                  transition={{ duration: 0.18 }}
                  className="block"
                >
                  <Moon size={20} />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          <div className="relative">
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center gap-2 sm:gap-3 px-2 sm:px-3 py-2 rounded-xl border border-transparent hover:border-[#DCE8EC] dark:hover:border-[#365564] hover:bg-[#F3F7F8] dark:hover:bg-[#203846] transition-all duration-200"
            >
              <div className="w-9 h-9 bg-[#0787C9] rounded-xl flex items-center justify-center shadow-sm">
                <User size={17} className="text-white" />
              </div>

              <div className="hidden sm:block text-left">
                <p className="text-sm font-semibold text-[#183B56] dark:text-[#EDF5F7]">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-[#718592] dark:text-[#A8BBC5] capitalize">
                  {user?.role}
                </p>
              </div>

              <ChevronDown
                size={16}
                className={`text-[#718592] dark:text-[#A8BBC5] transition-transform duration-200 ${isProfileOpen ? 'rotate-180' : ''}`}
              />
            </motion.button>

            <AnimatePresence>
              {isProfileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.97 }}
                  transition={{ duration: 0.18 }}
                  className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#1B3040] rounded-2xl border border-[#DCE8EC] dark:border-[#36505F] shadow-[0_12px_35px_rgba(24,59,86,0.15)] dark:shadow-black/30 overflow-hidden"
                >
                  <div className="p-4 bg-gradient-to-r from-[#F0F6F7] to-white dark:from-[#203B49] dark:to-[#1B3040] border-b border-[#DCE8EC] dark:border-[#36505F]">
                    <p className="text-xs text-[#718592] dark:text-[#A8BBC5] mb-1">
                      Signed in as
                    </p>
                    <p className="text-sm font-semibold text-[#183B56] dark:text-white break-all">
                      {user?.email}
                    </p>
                  </div>

                  <div className="py-2">
                    <button
                      type="button"
                      onClick={openMobileHotspot}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-[#425D6D] dark:text-[#D5E3E9] hover:bg-[#EAF4F3] dark:hover:bg-[#294653] hover:text-[#008B8B] transition-colors"
                    >
                      <Wifi size={17} />
                      Mobile Hotspot
                    </button>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                    >
                      <LogOut size={17} />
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
            className="fixed inset-0 bg-[#0B1B28]/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setIsHotspotOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 8 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 8 }}
              transition={{ duration: 0.2 }}
              className="bg-white dark:bg-[#1B3040] rounded-2xl border border-[#DCE8EC] dark:border-[#36505F] shadow-2xl w-full max-w-lg overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 bg-gradient-to-r from-[#00615C] to-[#008B8B] flex items-center justify-between">
                <div>
                  <div className="text-base font-semibold text-white">
                    Mobile Hotspot
                  </div>
                  <div className="text-xs text-white/75 mt-1">
                    Open this app on your phone (same WiFi)
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsHotspotOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-sm text-white/90 hover:bg-white/15 transition-colors"
                >
                  Close
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="text-sm leading-6 text-[#526B79] dark:text-[#D2E0E6]">
                  1) Make sure your mobile and PC are on the same WiFi network.
                  <br />
                  2) Open any one link below in your mobile browser.
                  <br />
                  3) If it doesn’t open, allow port 5000 in Windows Firewall.
                </div>

                {hotspotLoading && (
                  <div className="text-sm text-[#008B8B] dark:text-[#69C1BA]">
                    Generating link...
                  </div>
                )}

                {!!hotspotError && (
                  <div className="text-sm text-red-600">{hotspotError}</div>
                )}

                {!hotspotLoading && !hotspotError && hotspotUrls.length === 0 && (
                  <div className="text-sm text-[#718592] dark:text-[#A8BBC5]">
                    No network address found.
                  </div>
                )}

                <div className="space-y-2">
                  {hotspotUrls.map((u) => (
                    <div key={u} className="flex items-center gap-2">
                      <input
                        readOnly
                        value={u}
                        className="flex-1 min-w-0 px-3 py-2.5 rounded-lg border border-[#DCE8EC] dark:border-[#36505F] bg-[#F4F8F9] dark:bg-[#142735] text-[#183B56] dark:text-white text-xs"
                      />

                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(u).catch(() => {});
                        }}
                        className="px-4 py-2.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-[#00615C] to-[#008B8B] text-white hover:shadow-lg hover:shadow-[#008B8B]/20 hover:-translate-y-0.5 transition-all duration-200"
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

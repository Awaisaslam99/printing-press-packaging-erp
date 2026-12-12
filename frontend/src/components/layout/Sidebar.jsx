
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart3,
  Users,
  FileText,
  DollarSign,
  CreditCard,
  PieChart,
  Settings,
  Menu,
  X,
  Factory,
  Wrench,
  User,
  ChevronUp,
  LogOut,
  Wifi,
} from 'lucide-react';
import logoImage from '../../images/Meshy_AI_.png';
import { useAuthStore } from '../../store/authStore';

const Sidebar = ({ isOpen, setIsOpen }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isHotspotOpen, setIsHotspotOpen] = useState(false);
  const [hotspotLoading, setHotspotLoading] = useState(false);
  const [hotspotUrls, setHotspotUrls] = useState([]);
  const [hotspotError, setHotspotError] = useState('');
  const profileRef = useRef(null);

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!isProfileOpen) return;

    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isProfileOpen]);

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

  const menuItems = [
    { path: '/dashboard', label: 'Dashboard', icon: BarChart3 },
    { path: '/customers', label: 'Customers', icon: Users },
    { path: '/jobs', label: 'Jobs', icon: Factory },
    { path: '/production-setup', label: 'Production Setup', icon: Wrench },
    { path: '/invoices', label: 'Invoices', icon: FileText },
    { path: '/payments', label: 'Payments', icon: DollarSign },
    { path: '/expenses', label: 'Expenses', icon: CreditCard },
    { path: '/reports', label: 'Reports', icon: PieChart },
    { path: '/settings', label: 'Settings', icon: Settings },
  ];

  const isActive = (path) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  return (
    <>
      {/* Mobile Menu Button */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2.5 rounded-xl bg-primary-600 dark:bg-primary-700 text-white shadow-lg border border-primary-700 dark:border-primary-600"
        aria-label="Toggle sidebar"
      >
        {isOpen ? <X size={23} /> : <Menu size={23} />}
      </motion.button>

      {/* Sidebar */}
      <motion.aside
        initial={{ x: -224 }}
        animate={{ x: isOpen || isDesktop ? 0 : -224 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="sidebar-panel fixed left-0 top-0 h-screen w-56 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-40 lg:static lg:translate-x-0 flex flex-col shadow-[5px_0_25px_rgba(0,45,42,0.06)]"
      >
        {/* Logo */}
        <div className="shrink-0 flex justify-center items-center pt-6 pb-3 px-4 border-b border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="w-[130px] h-[130px] overflow-hidden flex items-center justify-center">
            <img
              src={logoImage}
              alt="Zain Khusnood Printers"
              className="w-[220%] h-[220%] max-w-none object-contain"
            />
          </div>
        </div>

        {/* Menu Heading */}
        <div className="px-5 pt-3 pb-1">
          <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400 dark:text-slate-500">
            Main Menu
          </p>
        </div>

        {/* Navigation */}
        <nav className="sidebar-scroll flex-1 overflow-y-auto py-2 space-y-1.5 px-0">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={`sidebar-link group relative flex items-center gap-3 px-6 py-3 text-sm overflow-hidden transition-all duration-300 ease-out ${
                  active
                    ? 'sidebar-link-active bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-primary-700 dark:hover:text-white hover:bg-primary-50 dark:hover:bg-primary-900/20 font-medium'
                }`}
              >
                {/* Hover Background Animation */}
                {!active && (
                  <motion.span
                    className="absolute inset-0 bg-gradient-to-r from-primary-50 dark:from-primary-900/30 to-transparent origin-left"
                    initial={{ scaleX: 0, opacity: 0 }}
                    whileHover={{ scaleX: 1, opacity: 1 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    style={{ pointerEvents: 'none' }}
                  />
                )}

                {/* Active Indicator */}
                {active && (
                  <motion.span
                    layoutId="sidebar-active-indicator"
                    className="absolute left-0 top-0 bottom-0 w-[3px] bg-primary-600"
                    transition={{
                      type: 'spring',
                      stiffness: 350,
                      damping: 30,
                    }}
                  />
                )}

                {/* Icon */}
                <motion.span
                  className="relative z-10 flex shrink-0"
                  whileHover={{
                    scale: 1.15,
                    rotate: active ? 0 : -8,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 400,
                    damping: 12,
                  }}
                >
                  <Icon
                    size={18}
                    strokeWidth={active ? 2.4 : 2}
                    className={`transition-colors duration-300 ${
                      active
                        ? 'text-primary-600 dark:text-primary-400'
                        : 'text-slate-400 dark:text-slate-500 group-hover:text-primary-600 dark:group-hover:text-primary-400'
                    }`}
                  />
                </motion.span>

                {/* Menu Label */}
                <motion.span
                  className="relative z-10 flex-1"
                  whileHover={{ x: 3 }}
                  transition={{
                    type: 'spring',
                    stiffness: 350,
                    damping: 20,
                  }}
                >
                  {item.label}
                </motion.span>

                {/* Active Dot */}
                {active && (
                  <motion.span
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="relative z-10 ml-auto w-1.5 h-1.5 rounded-full bg-primary-600"
                  />
                )}

                {/* Hover Arrow */}
                {!active && (
                  <motion.span
                    className="relative z-10 text-primary-600 dark:text-primary-400 opacity-0 group-hover:opacity-100 transition-all duration-300"
                    initial={{ x: -5 }}
                    whileHover={{ x: 0 }}
                  >
                    <span className="text-base">›</span>
                  </motion.span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer: Profile */}
        <div className="relative z-10 shrink-0 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-black/20" ref={profileRef}>
          <button
            type="button"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
          >
            <div className="w-9 h-9 shrink-0 bg-primary-600 rounded-xl flex items-center justify-center shadow-sm">
              <User size={17} className="text-white" />
            </div>

            <div className="flex-1 min-w-0 text-left">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-100 truncate">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 capitalize truncate">
                {user?.role}
              </p>
            </div>

            <ChevronUp
              size={16}
              className={`shrink-0 text-slate-400 dark:text-slate-500 transition-transform duration-200 ${isProfileOpen ? '' : 'rotate-180'}`}
            />
          </button>

          <AnimatePresence>
            {isProfileOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                transition={{ duration: 0.18 }}
                className="absolute left-2 right-2 bottom-full mb-2 z-10 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-[0_12px_35px_rgba(24,59,86,0.15)] dark:shadow-black/30 overflow-hidden"
              >
                <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700">
                  <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">
                    Signed in as
                  </p>
                  <p className="text-sm font-semibold text-slate-700 dark:text-white truncate" title={user?.email}>
                    {user?.email}
                  </p>
                </div>

                <div className="py-2">
                  <button
                    type="button"
                    onClick={openMobileHotspot}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-primary-50 dark:hover:bg-primary-900/20 hover:text-primary-700 dark:hover:text-primary-400 transition-colors"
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
      </motion.aside>

      {createPortal(
        <AnimatePresence>
          {isHotspotOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-[#0B1B28]/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4"
              onClick={() => setIsHotspotOpen(false)}
            >
              <motion.div
                initial={{ scale: 0.96, opacity: 0, y: 8 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.96, opacity: 0, y: 8 }}
                transition={{ duration: 0.2 }}
                className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-lg overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-5 py-4 bg-primary-600 flex items-center justify-between">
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
                    className="p-1.5 rounded-lg text-white/90 hover:bg-white/15 transition-colors"
                    aria-label="Close"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <div className="text-sm leading-6 text-slate-500 dark:text-slate-300">
                    1) Make sure your mobile and PC are on the same WiFi network.
                    <br />
                    2) Open any one link below in your mobile browser.
                    <br />
                    3) If it doesn’t open, allow port 5000 in Windows Firewall.
                  </div>

                  {hotspotLoading && (
                    <div className="text-sm text-primary-600 dark:text-primary-400">
                      Generating link...
                    </div>
                  )}

                  {!!hotspotError && (
                    <div className="text-sm text-red-600">{hotspotError}</div>
                  )}

                  {!hotspotLoading && !hotspotError && hotspotUrls.length === 0 && (
                    <div className="text-sm text-slate-400 dark:text-slate-500">
                      No network address found.
                    </div>
                  )}

                  <div className="space-y-2">
                    {hotspotUrls.map((u) => (
                      <div key={u} className="flex items-center gap-2">
                        <input
                          readOnly
                          value={u}
                          className="flex-1 min-w-0 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-white text-xs"
                        />

                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(u).catch(() => {});
                          }}
                          className="px-4 py-2.5 rounded-lg text-xs font-semibold bg-primary-600 text-white hover:bg-primary-700 hover:-translate-y-0.5 transition-all duration-200"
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
        </AnimatePresence>,
        document.body
      )}

      {/* Mobile Overlay */}
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-[#071824]/60 backdrop-blur-[2px] z-30 lg:hidden"
        />
      )}
    </>
  );
};

export default Sidebar;

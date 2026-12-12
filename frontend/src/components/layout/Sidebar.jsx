
import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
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
} from 'lucide-react';
import logoImage from '../../images/Meshy_AI_.png';

const Sidebar = ({ isOpen, setIsOpen }) => {
  const location = useLocation();
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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
        <div className="shrink-0 flex justify-center items-center py-8 px-4 border-b border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="w-[130px] h-[130px] overflow-hidden flex items-center justify-center">
            <img
              src={logoImage}
              alt="Zain Khusnood Printers"
              className="w-[220%] h-[220%] max-w-none object-contain"
            />
          </div>
        </div>

        {/* Menu Heading */}
        <div className="px-5 pt-6 pb-3">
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

        {/* Footer */}
        <div className="shrink-0 px-5 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-black/20">
          <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center tracking-wide">
            Printing Press ERP
          </p>
        </div>
      </motion.aside>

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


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
import logoImage from '../../images/Logo Image.png';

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
        className="lg:hidden fixed top-4 left-4 z-50 p-2.5 rounded-xl bg-white dark:bg-[#1B3040] text-[#00615C] dark:text-white shadow-lg border border-[#DCE8EC] dark:border-[#36505F]"
        aria-label="Toggle sidebar"
      >
        {isOpen ? <X size={23} /> : <Menu size={23} />}
      </motion.button>

      {/* Sidebar */}
      <motion.aside
        initial={{ x: -224 }}
        animate={{ x: isOpen || isDesktop ? 0 : -224 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="sidebar-panel fixed left-0 top-0 h-screen w-56 bg-[#003B38] dark:bg-[#092D2B] border-r border-[#07534D] z-40 lg:static lg:translate-x-0 flex flex-col shadow-[5px_0_25px_rgba(0,45,42,0.12)]"
      >
        {/* Logo */}
        <div className="shrink-0 flex justify-center items-center py-6 px-4 border-b border-[#14534F]">
          <img
            src={logoImage}
            alt="Zain Khusnood Printers"
            className="w-[130px] h-auto object-contain"
          />
        </div>

        {/* Menu Heading */}
        <div className="px-5 pt-6 pb-3">
          <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-[#A8D4CD]">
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
                    ? 'sidebar-link-active bg-white dark:bg-[#E7F4F1] text-[#006B65] dark:text-[#00615C] font-semibold shadow-sm'
                    : 'text-[#D5F0EB] hover:text-white hover:bg-[#07534D] font-medium'
                }`}
              >
                {/* Hover Background Animation */}
                {!active && (
                  <motion.span
                    className="absolute inset-0 bg-gradient-to-r from-[#087C72]/50 to-[#0B665F]/10 origin-left"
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
                    className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#008B8B]"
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
                        ? 'text-[#008B8B]'
                        : 'text-[#B5DED7] group-hover:text-[#70D1C5]'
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
                    className="relative z-10 ml-auto w-1.5 h-1.5 rounded-full bg-[#008B8B]"
                  />
                )}

                {/* Hover Arrow */}
                {!active && (
                  <motion.span
                    className="relative z-10 text-[#70D1C5] opacity-0 group-hover:opacity-100 transition-all duration-300"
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
        <div className="shrink-0 px-5 py-4 border-t border-[#14534F] bg-black/5">
          <p className="text-[11px] text-[#A8D4CD] text-center tracking-wide">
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

import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BarChart3, Users, FileText, DollarSign, CreditCard, PieChart, Settings, Menu, X, LogOut, Factory, Wrench } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import logoImage from '../../images/Logo Image.png';

const Sidebar = ({ isOpen, setIsOpen }) => {
  const location = useLocation();
  const logout = useAuthStore((state) => state.logout);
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
    { path: '/settings', label: 'Settings', icon: Settings }
  ];

  const isActive = (path) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-slate-100 dark:bg-slate-800"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar - a dark, branded panel so it reads as distinct from the
          light content area, with a solid highlight on the active page
          (not just a thin accent) so it's obvious at a glance which page
          is open. */}
      <motion.aside
        initial={{ x: -224 }}
        animate={{ x: isOpen || isDesktop ? 0 : -224 }}
        transition={{ duration: 0.3 }}
        className="fixed left-0 top-0 h-screen w-56 bg-teal-950 border-r border-teal-900 z-40 lg:static lg:translate-x-0 flex flex-col"
      >
        {/* Logo - fixed at the top, outside the scrollable nav area */}
        <div className="shrink-0 flex justify-center py-6 border-b border-teal-800/60">
          <img
            src={logoImage}
            alt="Zain Khusnood Printers"
            className="w-[130px] h-auto"
          />
        </div>

        <nav className="sidebar-scroll flex-1 overflow-y-auto py-4 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={`group relative flex items-center gap-3 px-6 py-2.5 text-sm transition-all duration-200 ${
                  active
                    ? 'bg-white text-teal-900 font-semibold'
                    : 'text-teal-100 hover:bg-teal-900/60 hover:text-white'
                }`}
              >
                <Icon
                  size={18}
                  className={`shrink-0 transition-transform duration-200 ${
                    active ? 'text-teal-700' : 'group-hover:scale-110'
                  }`}
                />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </motion.aside>

      {/* Mobile overlay */}
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
        />
      )}
    </>
  );
};

export default Sidebar;

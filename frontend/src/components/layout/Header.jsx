
import { motion, AnimatePresence } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';

const Header = ({ isDark, setIsDark }) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#172B3A]/95 backdrop-blur-xl border-b border-[#DCE8EC] dark:border-[#304957] shadow-sm transition-colors duration-300">
      <div className="h-16 pl-20 pr-4 sm:pr-6 lg:px-6 flex items-center justify-between">
        <div className="flex items-center min-w-0">
          <h1 className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap text-primary-600 dark:text-primary-400">
            Zain Group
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
        </div>
      </div>
    </header>
  );
};

export default Header;

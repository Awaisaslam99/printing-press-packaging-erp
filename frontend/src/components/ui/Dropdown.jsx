import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';

const Dropdown = ({ trigger, children, className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <div onClick={() => setIsOpen(!isOpen)}>
        {trigger}
      </div>
      
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -10 }}
          transition={{ duration: 0.2 }}
          className={`absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 shadow-lg z-50 ${className}`}
        >
          {children}
        </motion.div>
      )}
    </div>
  );
};

const DropdownItem = ({ children, onClick, className = '', disabled = false }) => {
  return (
    <button
      onClick={() => {
        if (!disabled) {
          onClick();
        }
      }}
      disabled={disabled}
      className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors duration-200 ${
        disabled 
          ? 'text-slate-400 dark:text-slate-600 cursor-not-allowed' 
          : 'text-slate-700 dark:text-slate-300'
      } ${className}`}
    >
      {children}
    </button>
  );
};

export { Dropdown, DropdownItem };

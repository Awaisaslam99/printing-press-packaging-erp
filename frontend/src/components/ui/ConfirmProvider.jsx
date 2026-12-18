import { createContext, useCallback, useContext, useRef, useState } from 'react';
import Modal from './Modal';
import Button from './Button';

// Replaces the browser's native window.confirm() with a styled modal
// consistent with the rest of the app. useConfirm() returns an async
// function that resolves true/false, so call sites can keep an
// `if (await confirm(...)) { ... }` shape.
const ConfirmContext = createContext(null);

export const ConfirmProvider = ({ children }) => {
  const [options, setOptions] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback((opts) => {
    const config = typeof opts === 'string' ? { message: opts } : opts;
    setOptions(config);
    return new Promise((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const handleClose = (result) => {
    setOptions(null);
    if (resolver.current) {
      resolver.current(result);
      resolver.current = null;
    }
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        isOpen={!!options}
        onClose={() => handleClose(false)}
        title={options?.title || 'Please confirm'}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-line">
            {options?.message}
          </p>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => handleClose(false)} className="flex-1">
              {options?.cancelText || 'Cancel'}
            </Button>
            <Button
              variant={options?.danger ? 'danger' : 'primary'}
              onClick={() => handleClose(true)}
              className="flex-1"
            >
              {options?.confirmText || 'Confirm'}
            </Button>
          </div>
        </div>
      </Modal>
    </ConfirmContext.Provider>
  );
};

export const useConfirm = () => {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within a ConfirmProvider');
  return ctx;
};

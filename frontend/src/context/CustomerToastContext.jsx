import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import CustomerToast from '@/components/customer/CustomerToast';

export const CustomerToastContext = createContext(null);

export function CustomerToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, options = {}) => {
    if (!message) {
      return;
    }
    setToast({
      id: Date.now(),
      message,
      tone: options.tone || 'success',
      durationMs: options.durationMs,
    });
  }, []);

  const hideToast = useCallback(() => {
    setToast(null);
  }, []);

  const value = useMemo(
    () => ({
      toast,
      showToast,
      hideToast,
    }),
    [toast, showToast, hideToast]
  );

  return (
    <CustomerToastContext.Provider value={value}>
      {children}
      <CustomerToast
        key={toast?.id}
        visible={Boolean(toast)}
        message={toast?.message}
        tone={toast?.tone}
        durationMs={toast?.durationMs}
        onDismiss={hideToast}
      />
    </CustomerToastContext.Provider>
  );
}

export function useCustomerToast() {
  const context = useContext(CustomerToastContext);
  if (!context) {
    return {
      toast: null,
      showToast: () => {},
      hideToast: () => {},
    };
  }
  return context;
}

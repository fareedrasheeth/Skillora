import { useContext } from 'react';
import { CustomerSupportContext } from '@/context/CustomerSupportContext';

export function useCustomerSupport() {
  const ctx = useContext(CustomerSupportContext);
  if (!ctx) {
    throw new Error(
      'useCustomerSupport must be used inside CustomerSupportProvider'
    );
  }
  return ctx;
}

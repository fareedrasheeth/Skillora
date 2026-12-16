import { useContext } from 'react';
import { CustomerCasesContext } from '@/context/CustomerCasesContext';

export function useCustomerCases() {
  const ctx = useContext(CustomerCasesContext);
  if (!ctx) {
    throw new Error(
      'useCustomerCases must be used inside CustomerCasesProvider'
    );
  }
  return ctx;
}

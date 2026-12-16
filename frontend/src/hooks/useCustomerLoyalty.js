import { useContext } from 'react';
import { CustomerLoyaltyContext } from '@/context/CustomerLoyaltyContext';

export function useCustomerLoyalty() {
  const ctx = useContext(CustomerLoyaltyContext);
  if (!ctx) {
    throw new Error(
      'useCustomerLoyalty must be used inside CustomerLoyaltyProvider'
    );
  }
  return ctx;
}

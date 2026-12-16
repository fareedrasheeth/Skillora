import { useContext } from 'react';
import { CustomerTrackingContext } from '@/context/CustomerTrackingContext';

export function useCustomerTracking() {
  const context = useContext(CustomerTrackingContext);
  if (!context) {
    throw new Error(
      'useCustomerTracking must be used within CustomerTrackingProvider'
    );
  }
  return context;
}

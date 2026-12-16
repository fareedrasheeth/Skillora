import { useContext } from 'react';
import { CustomerBookingsContext } from '@/context/CustomerBookingsContext';

export function useCustomerBookings() {
  const context = useContext(CustomerBookingsContext);
  if (!context) {
    throw new Error(
      'useCustomerBookings must be used within CustomerBookingsProvider'
    );
  }
  return context;
}

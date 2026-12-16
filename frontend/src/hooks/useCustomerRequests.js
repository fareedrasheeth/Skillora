import { useContext } from 'react';
import { CustomerRequestsContext } from '@/context/CustomerRequestsContext';

export function useCustomerRequests() {
  const context = useContext(CustomerRequestsContext);
  if (!context) {
    throw new Error(
      'useCustomerRequests must be used within CustomerRequestsProvider'
    );
  }
  return context;
}

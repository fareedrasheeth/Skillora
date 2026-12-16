import { useContext } from 'react';
import { CustomerDiscoveryContext } from '@/context/CustomerDiscoveryContext';

export function useCustomerDiscovery() {
  const context = useContext(CustomerDiscoveryContext);
  if (!context) {
    throw new Error(
      'useCustomerDiscovery must be used within CustomerDiscoveryProvider'
    );
  }
  return context;
}

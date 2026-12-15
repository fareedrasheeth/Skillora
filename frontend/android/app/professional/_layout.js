import { Stack } from 'expo-router';
import { ProfessionalProvider } from '../../src/features/professional/ProfessionalContext.js';

export default function ProfessionalLayout() {
  return (
    <ProfessionalProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </ProfessionalProvider>
  );
}

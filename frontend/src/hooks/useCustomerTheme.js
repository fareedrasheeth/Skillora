import { useContext } from 'react';
import { CustomerThemeContext } from '@/context/CustomerThemeContext';
import {
  ACCESSIBILITY,
  ELEVATION,
  GRID,
  MOTION,
  RADII,
  SPACING,
  TYPOGRAPHY,
  VIEWPORT,
  getCustomerTheme,
  getMotionDuration,
} from '@/constants/customerTheme';

export function useCustomerTheme() {
  const context = useContext(CustomerThemeContext);
  if (context) {
    return context;
  }

  return {
    mode: 'light',
    isDark: false,
    themePreference: 'light',
    setThemePreference: () => {},
    toggleTheme: () => {},
    reduceMotion: false,
    duration: (ms) => getMotionDuration(ms, false),
    colors: getCustomerTheme('light'),
    typography: TYPOGRAPHY,
    spacing: SPACING,
    radii: RADII,
    elevation: ELEVATION,
    motion: MOTION,
    grid: GRID,
    viewport: VIEWPORT,
    accessibility: ACCESSIBILITY,
  };
}

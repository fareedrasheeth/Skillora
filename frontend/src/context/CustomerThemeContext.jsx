import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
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
import { useColorScheme } from '@/hooks/use-color-scheme';

export const CustomerThemeContext = createContext(null);

export function CustomerThemeProvider({ initialPreference = 'light', children }) {
  const systemScheme = useColorScheme();
  const [themePreference, setThemePreference] = useState(initialPreference);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) {
          setReduceMotion(Boolean(enabled));
        }
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        setReduceMotion(Boolean(enabled));
      }
    );

    return () => {
      mounted = false;
      subscription?.remove?.();
    };
  }, []);

  const resolvedMode =
    themePreference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : themePreference === 'dark'
        ? 'dark'
        : 'light';

  const colors = useMemo(() => getCustomerTheme(resolvedMode), [resolvedMode]);

  const toggleTheme = useCallback(() => {
    setThemePreference((prev) => {
      const current =
        prev === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : prev;
      return current === 'dark' ? 'light' : 'dark';
    });
  }, [systemScheme]);

  const duration = useCallback(
    (ms) => getMotionDuration(ms, reduceMotion),
    [reduceMotion]
  );

  const value = useMemo(
    () => ({
      mode: resolvedMode,
      isDark: resolvedMode === 'dark',
      themePreference,
      setThemePreference,
      toggleTheme,
      reduceMotion,
      duration,
      colors,
      typography: TYPOGRAPHY,
      spacing: SPACING,
      radii: RADII,
      elevation: ELEVATION,
      motion: MOTION,
      grid: GRID,
      viewport: VIEWPORT,
      accessibility: ACCESSIBILITY,
    }),
    [resolvedMode, themePreference, toggleTheme, reduceMotion, duration, colors]
  );

  return (
    <CustomerThemeContext.Provider value={value}>
      {children}
    </CustomerThemeContext.Provider>
  );
}

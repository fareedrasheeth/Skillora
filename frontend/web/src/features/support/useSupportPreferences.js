import { useEffect, useLayoutEffect, useState } from 'react';

const storageKey = 'skillora.support.demo.preferences';
const darkMode = window.matchMedia('(prefers-color-scheme: dark)');

function readPreferences() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(storageKey));
  } catch {
    // Use defaults if the browser blocks storage or the saved data is invalid.
  }
  return {
    email: saved?.email !== false,
    reminders: saved?.reminders !== false,
    theme: ['light', 'dark'].includes(saved?.theme) ? saved.theme : null,
  };
}

export function useSupportPreferences() {
  const [preferences, setPreferences] = useState(readPreferences);
  const [draft, setDraft] = useState(null);
  const [systemDark, setSystemDark] = useState(darkMode.matches);
  const theme = draft?.theme ?? preferences.theme ?? (systemDark ? 'dark' : 'light');

  useEffect(() => {
    function followSystem(event) {
      setSystemDark(event.matches);
    }
    darkMode.addEventListener('change', followSystem);
    return () => darkMode.removeEventListener('change', followSystem);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    return () => { delete document.documentElement.dataset.theme; };
  }, [theme]);

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(draft));
    } catch {
      return false;
    }
    setPreferences(draft);
    return true;
  }

  return { preferences, draft, setDraft, save, theme };
}

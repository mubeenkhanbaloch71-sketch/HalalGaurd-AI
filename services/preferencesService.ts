const PREF_STORAGE_KEY = 'halalguard_preferences';

export const getSavedPreferences = (): string[] => {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(PREF_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.error("Failed to load preferences", e);
    return [];
  }
};

export const savePreferences = (prefs: string[]): void => {
  try {
    localStorage.setItem(PREF_STORAGE_KEY, JSON.stringify(prefs));
  } catch (e) {
    console.error("Failed to save preferences", e);
  }
};
import { AnalysisResult, HistoryItem } from '../types';

const STORAGE_KEY = 'halalguard_history';
const MAX_HISTORY_ITEMS = 50;

export const getHistory = (): HistoryItem[] => {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.error("Failed to load history", e);
    return [];
  }
};

export const addToHistory = (result: AnalysisResult): HistoryItem[] => {
  const history = getHistory();
  const newItem: HistoryItem = {
    id: Date.now().toString(36) + Math.random().toString(36).substring(2),
    timestamp: Date.now(),
    result
  };
  
  // Prepend new item and limit size
  const updated = [newItem, ...history].slice(0, MAX_HISTORY_ITEMS);
  
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error("Failed to save history", e);
  }
  
  return updated;
};

export const clearHistory = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error("Failed to clear history", e);
  }
};
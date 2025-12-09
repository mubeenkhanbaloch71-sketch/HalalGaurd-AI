import { Feedback } from '../types';

const FEEDBACK_STORAGE_KEY = 'halalguard_feedback';

export const saveFeedback = (feedback: Omit<Feedback, 'id' | 'timestamp'>): void => {
  if (typeof window === 'undefined') return;

  try {
    const stored = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    const currentFeedback: Feedback[] = stored ? JSON.parse(stored) : [];
    
    const newFeedback: Feedback = {
      ...feedback,
      id: Date.now().toString(36) + Math.random().toString(36).substring(2),
      timestamp: Date.now()
    };
    
    currentFeedback.push(newFeedback);
    localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(currentFeedback));
    console.log("Feedback saved:", newFeedback);
  } catch (error) {
    console.error('Error saving feedback:', error);
  }
};

export const getFeedback = (): Feedback[] => {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.error("Failed to load feedback", e);
    return [];
  }
};
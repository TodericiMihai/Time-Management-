"use client";

import { useState, useEffect, useCallback } from "react";

const TOUR_STORAGE_KEY = "timeManagement_tourPreferences";

interface TourPreferences {
  hasSeenWelcome: boolean;
  dontShowAgain: boolean;
}

const defaultPreferences: TourPreferences = {
  hasSeenWelcome: false,
  dontShowAgain: false,
};

export function useTourPreferences() {
  const [preferences, setPreferences] = useState<TourPreferences>(defaultPreferences);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load preferences from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(TOUR_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as TourPreferences;
        setPreferences(parsed);
      }
    } catch (error) {
      console.error("Error loading tour preferences:", error);
    }
    setIsLoaded(true);
  }, []);

  // Save preferences to localStorage
  const savePreferences = useCallback((newPreferences: TourPreferences) => {
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, JSON.stringify(newPreferences));
      setPreferences(newPreferences);
    } catch (error) {
      console.error("Error saving tour preferences:", error);
    }
  }, []);

  // Mark welcome as seen
  const markWelcomeSeen = useCallback(() => {
    savePreferences({
      ...preferences,
      hasSeenWelcome: true,
    });
  }, [preferences, savePreferences]);

  // Set don't show again preference
  const setDontShowAgain = useCallback((value: boolean) => {
    savePreferences({
      ...preferences,
      hasSeenWelcome: true,
      dontShowAgain: value,
    });
  }, [preferences, savePreferences]);

  // Check if we should show the welcome modal
  const shouldShowWelcome = isLoaded && !preferences.hasSeenWelcome && !preferences.dontShowAgain;

  // Reset preferences (for testing)
  const resetPreferences = useCallback(() => {
    savePreferences(defaultPreferences);
  }, [savePreferences]);

  return {
    preferences,
    isLoaded,
    shouldShowWelcome,
    markWelcomeSeen,
    setDontShowAgain,
    resetPreferences,
  };
}
import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'nativewind';

type ThemeContextType = {
  colorScheme: 'light' | 'dark';
  isDarkMode: boolean;
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = '@theme_preference';

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const { colorScheme, setColorScheme } = useColorScheme();
  const [currentTheme, setCurrentTheme] = useState<'light' | 'dark'>('light');

  // Sync local state with NativeWind colorScheme and persist
  useEffect(() => {
    if (colorScheme) {
      setCurrentTheme(colorScheme as 'light' | 'dark');
      AsyncStorage.setItem(THEME_STORAGE_KEY, colorScheme).catch((error) => {
        console.error('Error saving theme from nativewind change:', error);
      });
    }
  }, [colorScheme]);

  // Load persisted theme preference on mount
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme === 'light' || savedTheme === 'dark') {
          setColorScheme(savedTheme);
        }
      } catch (error) {
        console.error('Error loading theme:', error);
      }
    };
    loadTheme();
  }, [setColorScheme]);

  const toggleTheme = async () => {
    try {
      const nextTheme = currentTheme === 'light' ? 'dark' : 'light';
      setColorScheme(nextTheme);
      await AsyncStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  const setTheme = async (theme: 'light' | 'dark' | 'system') => {
    try {
      if (theme === 'system') {
        await AsyncStorage.removeItem(THEME_STORAGE_KEY);
        setColorScheme('system');
      } else {
        setColorScheme(theme);
        await AsyncStorage.setItem(THEME_STORAGE_KEY, theme);
      }
    } catch (error) {
      console.error('Error setting theme:', error);
    }
  };

  const isDarkMode = currentTheme === 'dark';

  return (
    <ThemeContext.Provider value={{ colorScheme: currentTheme, isDarkMode, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

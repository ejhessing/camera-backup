import React, {createContext, useContext, useState, useEffect, ReactNode} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DatabaseService from '../services/DatabaseService';
import {AppSettings, AppStats} from '../types';
import {DEFAULT_SETTINGS, APP_CONSTANTS} from '../config/app.config';

interface AppContextType {
  settings: AppSettings;
  stats: AppStats;
  isLoading: boolean;
  updateSettings: (newSettings: Partial<AppSettings>) => Promise<void>;
  refreshStats: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = (): AppContextType => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({children}) => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [stats, setStats] = useState<AppStats>({
    totalPhotosBackedUp: 0,
    totalVideosBackedUp: 0,
    storageSavedBytes: 0,
    pendingUploads: 0,
    failedUploads: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  // Load settings and stats on mount
  useEffect(() => {
    loadAppData();
  }, []);

  const loadAppData = async () => {
    setIsLoading(true);
    try {
      await Promise.all([loadSettings(), refreshStats()]);
    } catch (error) {
      console.error('Error loading app data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadSettings = async () => {
    try {
      const settingsJson = await AsyncStorage.getItem(APP_CONSTANTS.STORAGE_KEYS.SETTINGS);
      if (settingsJson) {
        const loadedSettings = JSON.parse(settingsJson);
        setSettings({...DEFAULT_SETTINGS, ...loadedSettings});
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const updateSettings = async (newSettings: Partial<AppSettings>) => {
    try {
      const updatedSettings = {...settings, ...newSettings};
      await AsyncStorage.setItem(
        APP_CONSTANTS.STORAGE_KEYS.SETTINGS,
        JSON.stringify(updatedSettings),
      );
      setSettings(updatedSettings);
    } catch (error) {
      console.error('Error updating settings:', error);
      throw error;
    }
  };

  const refreshStats = async () => {
    try {
      const dbStats = await DatabaseService.getStats();

      const newStats: AppStats = {
        totalPhotosBackedUp: dbStats.totalPhotos,
        totalVideosBackedUp: dbStats.totalVideos,
        storageSavedBytes: dbStats.storageSaved,
        pendingUploads: dbStats.pendingUploads,
        failedUploads: dbStats.failedUploads,
        lastSyncDate: Date.now(),
      };

      setStats(newStats);

      // Save stats to AsyncStorage
      await AsyncStorage.setItem(APP_CONSTANTS.STORAGE_KEYS.STATS, JSON.stringify(newStats));
    } catch (error) {
      console.error('Error refreshing stats:', error);
    }
  };

  const value: AppContextType = {
    settings,
    stats,
    isLoading,
    updateSettings,
    refreshStats,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

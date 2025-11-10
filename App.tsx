import React, {useEffect, useState} from 'react';
import {StatusBar, View, Text, StyleSheet, ActivityIndicator} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';

import {AppProvider} from './src/context/AppContext';
import DashboardScreen from './src/screens/DashboardScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import SettingsScreen from './src/screens/SettingsScreen';

import DatabaseService from './src/services/DatabaseService';
import S3Service from './src/services/S3Service';
import PhotoMonitorService from './src/services/PhotoMonitorService';
import BackgroundTaskService from './src/services/BackgroundTaskService';
import NotificationService from './src/services/NotificationService';

const Tab = createBottomTabNavigator();

const App: React.FC = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      console.log('Initializing Camera Backup app...');

      // Initialize database
      await DatabaseService.init();
      console.log('Database initialized');

      // Initialize S3 service
      S3Service.init();
      console.log('S3 service initialized');

      // Initialize photo monitor service
      await PhotoMonitorService.init();
      console.log('Photo monitor initialized');

      // Initialize notification service
      NotificationService.init();
      console.log('Notification service initialized');

      // Initialize background tasks
      await BackgroundTaskService.init();
      console.log('Background tasks initialized');

      setIsInitialized(true);
      console.log('App initialization complete');
    } catch (error) {
      console.error('Error initializing app:', error);
      setInitError(error instanceof Error ? error.message : 'Unknown error');
    }
  };

  if (initError) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorTitle}>Initialization Error</Text>
        <Text style={styles.errorText}>{initError}</Text>
      </View>
    );
  }

  if (!isInitialized) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4A90E2" />
        <Text style={styles.loadingText}>Initializing Camera Backup...</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AppProvider>
        <NavigationContainer>
          <StatusBar barStyle="light-content" backgroundColor="#4A90E2" />
          <Tab.Navigator
            screenOptions={{
              tabBarActiveTintColor: '#4A90E2',
              tabBarInactiveTintColor: '#999',
              headerStyle: {
                backgroundColor: '#4A90E2',
              },
              headerTintColor: '#fff',
              headerTitleStyle: {
                fontWeight: 'bold',
              },
            }}>
            <Tab.Screen
              name="Dashboard"
              component={DashboardScreen}
              options={{
                tabBarIcon: ({color, size}) => (
                  <Icon name="dashboard" size={size} color={color} />
                ),
                headerShown: false,
              }}
            />
            <Tab.Screen
              name="History"
              component={HistoryScreen}
              options={{
                tabBarIcon: ({color, size}) => (
                  <Icon name="history" size={size} color={color} />
                ),
                title: 'Upload History',
              }}
            />
            <Tab.Screen
              name="Settings"
              component={SettingsScreen}
              options={{
                tabBarIcon: ({color, size}) => (
                  <Icon name="settings" size={size} color={color} />
                ),
              }}
            />
          </Tab.Navigator>
        </NavigationContainer>
      </AppProvider>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 24,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#dc3545',
    marginBottom: 12,
  },
  errorText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
});

export default App;

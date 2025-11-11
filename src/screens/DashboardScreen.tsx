import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import {useApp} from '../context/AppContext';
import UploadQueueService from '../services/UploadQueueService';
import PhotoMonitorService from '../services/PhotoMonitorService';
import BackgroundTaskService from '../services/BackgroundTaskService';
import PermissionsService from '../services/PermissionsService';

const DashboardScreen: React.FC = () => {
  const {stats, refreshStats} = useApp();
  const [refreshing, setRefreshing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    checkPermissions();
  }, []);

  const checkPermissions = async () => {
    const hasPermissions = await PermissionsService.hasAllPermissions();
    if (!hasPermissions) {
      Alert.alert(
        'Permissions Required',
        'This app needs access to your photos to backup them.',
        [
          {
            text: 'Grant Permission',
            onPress: async () => {
              await PermissionsService.requestPermissionsWithUI();
            },
          },
          {text: 'Cancel', style: 'cancel'},
        ],
      );
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshStats();
    setRefreshing(false);
  };

  const handleManualBackup = async () => {
    try {
      setIsUploading(true);

      // Check permissions
      const hasPermissions = await PermissionsService.hasAllPermissions();
      if (!hasPermissions) {
        const granted = await PermissionsService.requestPermissionsWithUI();
        if (!granted) {
          return;
        }
      }

      // Scan for new media
      Alert.alert('Scanning', 'Scanning for new photos and videos...');
      const newMediaCount = await PhotoMonitorService.scanForNewMedia();

      if (newMediaCount === 0) {
        Alert.alert('No New Media', 'No new photos or videos found to backup.');
        await refreshStats();
        return;
      }

      // Start upload queue
      Alert.alert(
        'Backup Started',
        `Found ${newMediaCount} new items. Upload will start in background.`,
      );
      await UploadQueueService.processQueue();
      await refreshStats();
    } catch (error) {
      console.error('Error starting manual backup:', error);
      Alert.alert('Error', 'Failed to start backup. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  const formatDate = (timestamp?: number): string => {
    if (!timestamp) return 'Never';
    const date = new Date(timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View style={styles.header}>
        <Text style={styles.title}>Camera Backup</Text>
        <Text style={styles.subtitle}>Your photos are safe in the cloud</Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.totalPhotosBackedUp}</Text>
          <Text style={styles.statLabel}>Photos Backed Up</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.totalVideosBackedUp}</Text>
          <Text style={styles.statLabel}>Videos Backed Up</Text>
        </View>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{formatBytes(stats.storageSavedBytes)}</Text>
          <Text style={styles.statLabel}>Storage Saved</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.pendingUploads}</Text>
          <Text style={styles.statLabel}>Pending Uploads</Text>
        </View>
      </View>

      {stats.failedUploads > 0 && (
        <View style={styles.warningCard}>
          <Text style={styles.warningText}>
            {stats.failedUploads} upload{stats.failedUploads > 1 ? 's' : ''} failed
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={async () => {
              await UploadQueueService.retryFailedUploads();
              await refreshStats();
            }}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.infoCard}>
        <Text style={styles.infoLabel}>Last Sync</Text>
        <Text style={styles.infoValue}>{formatDate(stats.lastSyncDate)}</Text>
      </View>

      <TouchableOpacity
        style={[styles.button, isUploading && styles.buttonDisabled]}
        onPress={handleManualBackup}
        disabled={isUploading}>
        <Text style={styles.buttonText}>
          {isUploading ? 'Scanning...' : 'Manual Backup'}
        </Text>
      </TouchableOpacity>

      <View style={styles.infoBox}>
        <Text style={styles.infoBoxTitle}>How it works:</Text>
        <Text style={styles.infoBoxText}>
          1. App automatically monitors your camera roll for new photos and videos{'\n'}
          2. New media is uploaded to your private S3 bucket{'\n'}
          3. After 30 days (configurable), backed-up files are deleted from your device{'\n'}
          4. Your photos remain safe in the cloud
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#4A90E2',
    padding: 24,
    paddingTop: 48,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: 'white',
    opacity: 0.9,
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  warningCard: {
    backgroundColor: '#FFF3CD',
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  warningText: {
    fontSize: 14,
    color: '#856404',
    flex: 1,
  },
  retryButton: {
    backgroundColor: '#856404',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: 'white',
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  button: {
    backgroundColor: '#4A90E2',
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  infoBox: {
    backgroundColor: 'white',
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoBoxTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  infoBoxText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22,
  },
});

export default DashboardScreen;

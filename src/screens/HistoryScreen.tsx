import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import DatabaseService from '../services/DatabaseService';
import {BackupRecord, UploadStatus} from '../types';
import {format} from 'date-fns';

const HistoryScreen: React.FC = () => {
  const [records, setRecords] = useState<BackupRecord[]>([]);
  const [filter, setFilter] = useState<'all' | UploadStatus>('all');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadRecords();
  }, [filter]);

  const loadRecords = async () => {
    try {
      let loadedRecords: BackupRecord[];

      if (filter === 'all') {
        // Get all records (you'd need to implement this in DatabaseService)
        const completed = await DatabaseService.getRecordsByStatus(UploadStatus.COMPLETED);
        const pending = await DatabaseService.getRecordsByStatus(UploadStatus.PENDING);
        const uploading = await DatabaseService.getRecordsByStatus(UploadStatus.UPLOADING);
        const failed = await DatabaseService.getRecordsByStatus(UploadStatus.FAILED);

        loadedRecords = [...completed, ...pending, ...uploading, ...failed].sort(
          (a, b) => b.captureDate - a.captureDate,
        );
      } else {
        loadedRecords = await DatabaseService.getRecordsByStatus(filter);
      }

      setRecords(loadedRecords);
    } catch (error) {
      console.error('Error loading records:', error);
      Alert.alert('Error', 'Failed to load upload history');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRecords();
    setRefreshing(false);
  };

  const getStatusColor = (status: UploadStatus): string => {
    switch (status) {
      case UploadStatus.COMPLETED:
        return '#28a745';
      case UploadStatus.UPLOADING:
        return '#007bff';
      case UploadStatus.PENDING:
        return '#ffc107';
      case UploadStatus.FAILED:
        return '#dc3545';
      default:
        return '#6c757d';
    }
  };

  const getStatusText = (status: UploadStatus): string => {
    switch (status) {
      case UploadStatus.COMPLETED:
        return 'Completed';
      case UploadStatus.UPLOADING:
        return 'Uploading';
      case UploadStatus.PENDING:
        return 'Pending';
      case UploadStatus.FAILED:
        return 'Failed';
      default:
        return 'Unknown';
    }
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  const formatDate = (timestamp: number): string => {
    return format(new Date(timestamp), 'MMM dd, yyyy HH:mm');
  };

  const renderItem = ({item}: {item: BackupRecord}) => (
    <TouchableOpacity
      style={styles.recordItem}
      onPress={() => {
        Alert.alert(
          item.filename,
          `Status: ${getStatusText(item.uploadStatus)}\n` +
            `Size: ${formatBytes(item.fileSize)}\n` +
            `Captured: ${formatDate(item.captureDate)}\n` +
            ${item.uploadDate ? `Uploaded: ${formatDate(item.uploadDate)}\n` : ''}` +
            `${item.s3Key ? `S3 Key: ${item.s3Key}\n` : ''}` +
            `${item.lastError ? `Error: ${item.lastError}` : ''}`,
        );
      }}>
      <View style={styles.recordHeader}>
        <Text style={styles.recordFilename} numberOfLines={1}>
          {item.filename}
        </Text>
        <View
          style={[styles.statusBadge, {backgroundColor: getStatusColor(item.uploadStatus)}]}>
          <Text style={styles.statusText}>{getStatusText(item.uploadStatus)}</Text>
        </View>
      </View>

      <View style={styles.recordDetails}>
        <Text style={styles.recordDetail}>{formatBytes(item.fileSize)}</Text>
        <Text style={styles.recordDetail}>•</Text>
        <Text style={styles.recordDetail}>{formatDate(item.captureDate)}</Text>
      </View>

      {item.lastError && (
        <Text style={styles.errorText} numberOfLines={2}>
          {item.lastError}
        </Text>
      )}

      {item.deletionEligibleDate && item.uploadStatus === UploadStatus.COMPLETED && (
        <Text style={styles.deletionText}>
          Will be deleted: {formatDate(item.deletionEligibleDate)}
        </Text>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterButton, filter === 'all' && styles.filterButtonActive]}
          onPress={() => setFilter('all')}>
          <Text
            style={[
              styles.filterButtonText,
              filter === 'all' && styles.filterButtonTextActive,
            ]}>
            All
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            filter === UploadStatus.COMPLETED && styles.filterButtonActive,
          ]}
          onPress={() => setFilter(UploadStatus.COMPLETED)}>
          <Text
            style={[
              styles.filterButtonText,
              filter === UploadStatus.COMPLETED && styles.filterButtonTextActive,
            ]}>
            Completed
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            filter === UploadStatus.PENDING && styles.filterButtonActive,
          ]}
          onPress={() => setFilter(UploadStatus.PENDING)}>
          <Text
            style={[
              styles.filterButtonText,
              filter === UploadStatus.PENDING && styles.filterButtonTextActive,
            ]}>
            Pending
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            filter === UploadStatus.FAILED && styles.filterButtonActive,
          ]}
          onPress={() => setFilter(UploadStatus.FAILED)}>
          <Text
            style={[
              styles.filterButtonText,
              filter === UploadStatus.FAILED && styles.filterButtonTextActive,
            ]}>
            Failed
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={records}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No records found</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  filterContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  filterButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#4A90E2',
  },
  filterButtonText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  filterButtonTextActive: {
    color: 'white',
  },
  listContent: {
    padding: 16,
  },
  recordItem: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  recordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  recordFilename: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  recordDetails: {
    flexDirection: 'row',
    gap: 8,
  },
  recordDetail: {
    fontSize: 13,
    color: '#666',
  },
  errorText: {
    fontSize: 12,
    color: '#dc3545',
    marginTop: 8,
  },
  deletionText: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
    fontStyle: 'italic',
  },
  emptyContainer: {
    padding: 48,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
});

export default HistoryScreen;

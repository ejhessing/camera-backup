import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import {useApp} from '../context/AppContext';
import DatabaseService from '../services/DatabaseService';
import BackgroundTaskService from '../services/BackgroundTaskService';

const SettingsScreen: React.FC = () => {
  const {settings, updateSettings, refreshStats} = useApp();
  const [retentionDays, setRetentionDays] = useState(
    String(settings.retentionPeriodDays),
  );
  const [compressionQuality, setCompressionQuality] = useState(
    String(settings.compressionQuality),
  );

  const handleToggle = async (key: keyof typeof settings, value: boolean) => {
    try {
      await updateSettings({[key]: value});
    } catch (error) {
      Alert.alert('Error', 'Failed to update setting');
    }
  };

  const handleRetentionDaysChange = async () => {
    const days = parseInt(retentionDays, 10);
    if (isNaN(days) || days < 1 || days > 365) {
      Alert.alert('Invalid Input', 'Please enter a number between 1 and 365');
      return;
    }

    try {
      await updateSettings({retentionPeriodDays: days});
      Alert.alert('Success', 'Retention period updated');
    } catch (error) {
      Alert.alert('Error', 'Failed to update retention period');
    }
  };

  const handleCompressionQualityChange = async () => {
    const quality = parseInt(compressionQuality, 10);
    if (isNaN(quality) || quality < 1 || quality > 100) {
      Alert.alert('Invalid Input', 'Please enter a number between 1 and 100');
      return;
    }

    try {
      await updateSettings({compressionQuality: quality});
      Alert.alert('Success', 'Compression quality updated');
    } catch (error) {
      Alert.alert('Error', 'Failed to update compression quality');
    }
  };

  const handleClearDatabase = () => {
    Alert.alert(
      'Clear Database',
      'This will remove all backup records from the local database. Files in S3 will NOT be affected. Are you sure?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await DatabaseService.clearAllRecords();
              await refreshStats();
              Alert.alert('Success', 'Database cleared');
            } catch (error) {
              Alert.alert('Error', 'Failed to clear database');
            }
          },
        },
      ],
    );
  };

  const handleTestBackgroundTask = async () => {
    try {
      Alert.alert('Testing', 'Running background tasks manually...');
      await BackgroundTaskService.triggerPhotoScan();
      await BackgroundTaskService.triggerUploadProcessing();
      await refreshStats();
      Alert.alert('Success', 'Background tasks completed');
    } catch (error) {
      Alert.alert('Error', 'Failed to run background tasks');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Upload Settings</Text>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>WiFi Only</Text>
            <Text style={styles.settingDescription}>
              Only upload when connected to WiFi
            </Text>
          </View>
          <Switch
            value={settings.wifiOnly}
            onValueChange={(value) => handleToggle('wifiOnly', value)}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Auto Backup</Text>
            <Text style={styles.settingDescription}>
              Automatically backup new photos and videos
            </Text>
          </View>
          <Switch
            value={settings.autoBackupEnabled}
            onValueChange={(value) => handleToggle('autoBackupEnabled', value)}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Compress Images</Text>
            <Text style={styles.settingDescription}>
              Compress images before uploading to save bandwidth
            </Text>
          </View>
          <Switch
            value={settings.compressImages}
            onValueChange={(value) => handleToggle('compressImages', value)}
          />
        </View>

        {settings.compressImages && (
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Compression Quality (1-100)</Text>
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                value={compressionQuality}
                onChangeText={setCompressionQuality}
                keyboardType="numeric"
                placeholder="80"
              />
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleCompressionQualityChange}>
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Deletion Settings</Text>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Retention Period (days)</Text>
          <Text style={styles.inputDescription}>
            Files will be deleted from device after this many days
          </Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={retentionDays}
              onChangeText={setRetentionDays}
              keyboardType="numeric"
              placeholder="30"
            />
            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleRetentionDaysChange}>
              <Text style={styles.saveButtonText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notifications</Text>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Enable Notifications</Text>
            <Text style={styles.settingDescription}>
              Show notifications for uploads and deletions
            </Text>
          </View>
          <Switch
            value={settings.notificationsEnabled}
            onValueChange={(value) => handleToggle('notificationsEnabled', value)}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>AWS Configuration</Text>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>S3 Bucket</Text>
          <Text style={styles.infoValue}>{settings.s3Bucket}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Region</Text>
          <Text style={styles.infoValue}>{settings.s3Region}</Text>
        </View>

        <Text style={styles.warningText}>
          To change AWS settings, update the configuration in src/config/aws.config.ts
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Advanced</Text>

        <TouchableOpacity style={styles.actionButton} onPress={handleTestBackgroundTask}>
          <Text style={styles.actionButtonText}>Test Background Tasks</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.dangerButton]}
          onPress={handleClearDatabase}>
          <Text style={styles.actionButtonText}>Clear Local Database</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Camera Backup v1.0.0</Text>
        <Text style={styles.footerText}>
          Photos are backed up to your private S3 bucket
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
  section: {
    backgroundColor: 'white',
    marginTop: 16,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingLabel: {
    fontSize: 16,
    color: '#333',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 13,
    color: '#666',
  },
  inputContainer: {
    marginTop: 16,
  },
  inputLabel: {
    fontSize: 16,
    color: '#333',
    marginBottom: 4,
    fontWeight: '500',
  },
  inputDescription: {
    fontSize: 13,
    color: '#666',
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  saveButton: {
    backgroundColor: '#4A90E2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: 'center',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  infoRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    color: '#333',
  },
  warningText: {
    fontSize: 13,
    color: '#FF9500',
    marginTop: 12,
    fontStyle: 'italic',
  },
  actionButton: {
    backgroundColor: '#4A90E2',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  dangerButton: {
    backgroundColor: '#DC3545',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    padding: 24,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 13,
    color: '#999',
    marginBottom: 4,
  },
});

export default SettingsScreen;

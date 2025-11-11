import {AppSettings} from '../types';

/**
 * Default Application Settings
 */
export const DEFAULT_SETTINGS: AppSettings = {
  wifiOnly: true,
  retentionPeriodDays: 30,
  autoBackupEnabled: true,
  compressImages: true,
  compressionQuality: 80,
  notificationsEnabled: true,
  s3Bucket: process.env.AWS_S3_BUCKET || 'your-camera-backup-bucket',
  s3Region: process.env.AWS_REGION || 'us-east-1',
};

/**
 * Application Constants
 */
export const APP_CONSTANTS = {
  // Database
  DB_NAME: 'camera_backup.db',
  DB_VERSION: 1,

  // AsyncStorage Keys
  STORAGE_KEYS: {
    SETTINGS: '@camera_backup:settings',
    LAST_SYNC: '@camera_backup:last_sync',
    STATS: '@camera_backup:stats',
  },

  // Background Tasks
  BACKGROUND_TASKS: {
    PHOTO_MONITOR: 'camera-backup-photo-monitor',
    DELETION_CHECK: 'camera-backup-deletion-check',
    UPLOAD_PROCESSOR: 'camera-backup-upload-processor',
  },

  // Upload Configuration
  UPLOAD: {
    BATCH_SIZE: 10,
    MAX_CONCURRENT: 3,
    RETRY_DELAY_MS: 2000,
    MAX_RETRIES: 3,
  },

  // Notification Channels
  NOTIFICATION_CHANNELS: {
    UPLOAD_PROGRESS: 'upload_progress',
    UPLOAD_COMPLETE: 'upload_complete',
    UPLOAD_ERROR: 'upload_error',
    DELETION: 'deletion',
  },

  // Time Constants (milliseconds)
  TIME: {
    HOUR: 60 * 60 * 1000,
    DAY: 24 * 60 * 60 * 1000,
    WEEK: 7 * 24 * 60 * 60 * 1000,
  },

  // Image Compression
  COMPRESSION: {
    MAX_WIDTH: 1920,
    MAX_HEIGHT: 1920,
    DEFAULT_QUALITY: 80,
  },
};

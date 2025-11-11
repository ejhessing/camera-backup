export enum UploadStatus {
  PENDING = 'pending',
  UPLOADING = 'uploading',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum MediaType {
  PHOTO = 'photo',
  VIDEO = 'video',
}

export interface MediaAsset {
  id: string;
  uri: string;
  filename: string;
  type: MediaType;
  size: number;
  width: number;
  height: number;
  creationDate: number; // timestamp
  location?: {
    latitude: number;
    longitude: number;
  };
}

export interface BackupRecord {
  id: string;
  localUri: string;
  filename: string;
  mediaType: MediaType;
  fileSize: number;
  captureDate: number; // timestamp
  uploadDate?: number; // timestamp
  uploadStatus: UploadStatus;
  s3Key?: string;
  s3Bucket?: string;
  deletionEligibleDate?: number; // timestamp
  retryCount: number;
  lastError?: string;
  metadata?: {
    width?: number;
    height?: number;
    location?: {
      latitude: number;
      longitude: number;
    };
  };
}

export interface AppSettings {
  wifiOnly: boolean;
  retentionPeriodDays: number;
  autoBackupEnabled: boolean;
  compressImages: boolean;
  compressionQuality: number; // 0-100
  notificationsEnabled: boolean;
  s3Bucket: string;
  s3Region: string;
}

export interface UploadProgress {
  id: string;
  filename: string;
  progress: number; // 0-100
  bytesUploaded: number;
  totalBytes: number;
}

export interface AppStats {
  totalPhotosBackedUp: number;
  totalVideosBackedUp: number;
  storageSavedBytes: number;
  pendingUploads: number;
  failedUploads: number;
  lastBackupDate?: number;
  lastSyncDate?: number;
}

export interface NetworkInfo {
  isConnected: boolean;
  isWifi: boolean;
  isCellular: boolean;
}

export interface AWSConfig {
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  bucket: string;
}

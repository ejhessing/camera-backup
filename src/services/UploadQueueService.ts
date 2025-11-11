import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DatabaseService from './DatabaseService';
import S3Service from './S3Service';
import {BackupRecord, UploadStatus, UploadProgress, NetworkInfo} from '../types';
import {APP_CONSTANTS, DEFAULT_SETTINGS} from '../config/app.config';

type UploadProgressCallback = (progress: UploadProgress) => void;
type UploadCompleteCallback = (record: BackupRecord, success: boolean) => void;

class UploadQueueService {
  private isProcessing = false;
  private currentUploads: Set<string> = new Set();
  private progressCallbacks: Map<string, UploadProgressCallback> = new Map();
  private completeCallbacks: UploadCompleteCallback[] = [];

  /**
   * Add a callback for upload progress
   */
  onProgress(id: string, callback: UploadProgressCallback): void {
    this.progressCallbacks.set(id, callback);
  }

  /**
   * Add a callback for upload completion
   */
  onComplete(callback: UploadCompleteCallback): void {
    this.completeCallbacks.push(callback);
  }

  /**
   * Remove progress callback
   */
  removeProgressCallback(id: string): void {
    this.progressCallbacks.delete(id);
  }

  /**
   * Get current network info
   */
  private async getNetworkInfo(): Promise<NetworkInfo> {
    const state = await NetInfo.fetch();

    return {
      isConnected: state.isConnected || false,
      isWifi: state.type === 'wifi',
      isCellular: state.type === 'cellular',
    };
  }

  /**
   * Check if upload should proceed based on network settings
   */
  private async shouldUpload(): Promise<{allowed: boolean; reason?: string}> {
    const networkInfo = await this.getNetworkInfo();

    if (!networkInfo.isConnected) {
      return {allowed: false, reason: 'No network connection'};
    }

    // Check WiFi-only setting
    const settingsJson = await AsyncStorage.getItem(APP_CONSTANTS.STORAGE_KEYS.SETTINGS);
    const settings = settingsJson ? JSON.parse(settingsJson) : DEFAULT_SETTINGS;

    if (settings.wifiOnly && !networkInfo.isWifi) {
      return {allowed: false, reason: 'WiFi-only mode enabled'};
    }

    return {allowed: true};
  }

  /**
   * Process upload queue
   */
  async processQueue(): Promise<void> {
    if (this.isProcessing) {
      console.log('Upload queue already processing');
      return;
    }

    this.isProcessing = true;

    try {
      // Check if we should upload
      const uploadCheck = await this.shouldUpload();
      if (!uploadCheck.allowed) {
        console.log(`Upload not allowed: ${uploadCheck.reason}`);
        return;
      }

      // Get pending uploads
      const pendingRecords = await DatabaseService.getPendingUploads(
        APP_CONSTANTS.UPLOAD.BATCH_SIZE,
      );

      if (pendingRecords.length === 0) {
        console.log('No pending uploads');
        return;
      }

      console.log(`Processing ${pendingRecords.length} uploads`);

      // Process uploads in batches
      const uploadPromises: Promise<void>[] = [];

      for (const record of pendingRecords) {
        if (this.currentUploads.size >= APP_CONSTANTS.UPLOAD.MAX_CONCURRENT) {
          // Wait for at least one upload to complete
          await Promise.race(uploadPromises);
        }

        uploadPromises.push(this.uploadRecord(record));
      }

      // Wait for all uploads to complete
      await Promise.all(uploadPromises);

      console.log('Upload queue processing complete');
    } catch (error) {
      console.error('Error processing upload queue:', error);
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Upload a single record
   */
  private async uploadRecord(record: BackupRecord): Promise<void> {
    if (this.currentUploads.has(record.id)) {
      console.log(`Upload already in progress for ${record.id}`);
      return;
    }

    this.currentUploads.add(record.id);

    try {
      // Update status to uploading
      await DatabaseService.updateRecord(record.id, {
        uploadStatus: UploadStatus.UPLOADING,
      });

      // Upload to S3 with progress callback
      const result = await S3Service.uploadWithRetry(record, APP_CONSTANTS.UPLOAD.MAX_RETRIES, (progress) => {
        const callback = this.progressCallbacks.get(record.id);
        if (callback) {
          callback(progress);
        }
      });

      if (result.success) {
        // Calculate deletion eligible date
        const settingsJson = await AsyncStorage.getItem(APP_CONSTANTS.STORAGE_KEYS.SETTINGS);
        const settings = settingsJson ? JSON.parse(settingsJson) : DEFAULT_SETTINGS;
        const retentionPeriodMs = settings.retentionPeriodDays * APP_CONSTANTS.TIME.DAY;
        const deletionEligibleDate = Date.now() + retentionPeriodMs;

        // Update record as completed
        await DatabaseService.updateRecord(record.id, {
          uploadStatus: UploadStatus.COMPLETED,
          uploadDate: Date.now(),
          s3Key: result.s3Key,
          s3Bucket: result.s3Bucket,
          deletionEligibleDate,
          lastError: undefined,
        });

        console.log(`Successfully uploaded ${record.filename}`);

        // Notify completion callbacks
        this.notifyComplete(record, true);
      } else {
        // Update record as failed
        await DatabaseService.updateRecord(record.id, {
          uploadStatus: UploadStatus.FAILED,
          retryCount: record.retryCount + 1,
          lastError: result.error,
        });

        console.error(`Failed to upload ${record.filename}: ${result.error}`);

        // Notify completion callbacks
        this.notifyComplete(record, false);
      }
    } catch (error) {
      console.error(`Error uploading ${record.filename}:`, error);

      // Update record as failed
      await DatabaseService.updateRecord(record.id, {
        uploadStatus: UploadStatus.FAILED,
        retryCount: record.retryCount + 1,
        lastError: error instanceof Error ? error.message : 'Unknown error',
      });

      // Notify completion callbacks
      this.notifyComplete(record, false);
    } finally {
      this.currentUploads.delete(record.id);
    }
  }

  /**
   * Retry failed uploads
   */
  async retryFailedUploads(): Promise<void> {
    const failedRecords = await DatabaseService.getRecordsByStatus(UploadStatus.FAILED);

    // Reset failed records to pending if they haven't exceeded max retries
    for (const record of failedRecords) {
      if (record.retryCount < APP_CONSTANTS.UPLOAD.MAX_RETRIES) {
        await DatabaseService.updateRecord(record.id, {
          uploadStatus: UploadStatus.PENDING,
        });
      }
    }

    // Process the queue
    await this.processQueue();
  }

  /**
   * Cancel all uploads
   */
  cancelAll(): void {
    this.currentUploads.clear();
    this.isProcessing = false;
  }

  /**
   * Get upload queue status
   */
  async getQueueStatus(): Promise<{
    pending: number;
    uploading: number;
    failed: number;
    completed: number;
  }> {
    const stats = await DatabaseService.getStats();

    return {
      pending: stats.pendingUploads,
      uploading: this.currentUploads.size,
      failed: stats.failedUploads,
      completed: stats.totalBackedUp,
    };
  }

  /**
   * Notify completion callbacks
   */
  private notifyComplete(record: BackupRecord, success: boolean): void {
    for (const callback of this.completeCallbacks) {
      try {
        callback(record, success);
      } catch (error) {
        console.error('Error in completion callback:', error);
      }
    }
  }

  /**
   * Check if processing
   */
  isQueueProcessing(): boolean {
    return this.isProcessing;
  }

  /**
   * Get currently uploading files
   */
  getCurrentUploads(): string[] {
    return Array.from(this.currentUploads);
  }
}

export default new UploadQueueService();

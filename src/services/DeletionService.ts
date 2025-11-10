import RNFS from 'react-native-fs';
import {CameraRoll} from '@react-native-camera-roll/camera-roll';
import DatabaseService from './DatabaseService';
import S3Service from './S3Service';
import {BackupRecord} from '../types';

export interface DeletionResult {
  success: boolean;
  deleted: number;
  failed: number;
  errors: Array<{filename: string; error: string}>;
}

class DeletionService {
  /**
   * Process deletions for eligible media
   */
  async processEligibleDeletions(): Promise<DeletionResult> {
    const result: DeletionResult = {
      success: true,
      deleted: 0,
      failed: 0,
      errors: [],
    };

    try {
      // Get records eligible for deletion
      const eligibleRecords = await DatabaseService.getRecordsEligibleForDeletion();

      console.log(`Found ${eligibleRecords.length} records eligible for deletion`);

      if (eligibleRecords.length === 0) {
        return result;
      }

      // Process each record
      for (const record of eligibleRecords) {
        try {
          // Verify file exists in S3 before deleting locally
          const s3Exists = record.s3Key ? await S3Service.fileExists(record.s3Key) : false;

          if (!s3Exists) {
            console.warn(
              `File ${record.filename} not found in S3, skipping local deletion`,
            );
            result.failed++;
            result.errors.push({
              filename: record.filename,
              error: 'File not found in S3',
            });
            continue;
          }

          // Delete local file
          const deleteResult = await this.deleteLocalFile(record);

          if (deleteResult.success) {
            // Update database record to mark as deleted
            await DatabaseService.deleteRecord(record.id);
            result.deleted++;
            console.log(`Successfully deleted ${record.filename}`);
          } else {
            result.failed++;
            result.errors.push({
              filename: record.filename,
              error: deleteResult.error || 'Unknown error',
            });
          }
        } catch (error) {
          console.error(`Error processing deletion for ${record.filename}:`, error);
          result.failed++;
          result.errors.push({
            filename: record.filename,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }

      result.success = result.failed === 0;
      return result;
    } catch (error) {
      console.error('Error processing eligible deletions:', error);
      result.success = false;
      result.errors.push({
        filename: 'N/A',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return result;
    }
  }

  /**
   * Delete local file
   */
  private async deleteLocalFile(record: BackupRecord): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const cleanUri = record.localUri.replace('file://', '');

      // Check if file exists
      const exists = await RNFS.exists(cleanUri);

      if (!exists) {
        console.log(`File ${record.filename} already deleted or not found`);
        return {success: true};
      }

      // Try to delete using CameraRoll API (safer for iOS/Android)
      try {
        await CameraRoll.deletePhotos([record.localUri]);
        return {success: true};
      } catch (cameraRollError) {
        console.warn('CameraRoll delete failed, trying RNFS:', cameraRollError);

        // Fallback to RNFS delete
        await RNFS.unlink(cleanUri);
        return {success: true};
      }
    } catch (error) {
      console.error(`Error deleting local file ${record.filename}:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Manually delete a specific file
   */
  async deleteFile(recordId: string): Promise<{success: boolean; error?: string}> {
    try {
      const record = await DatabaseService.getRecord(recordId);

      if (!record) {
        return {success: false, error: 'Record not found'};
      }

      // Verify S3 upload
      const s3Exists = record.s3Key ? await S3Service.fileExists(record.s3Key) : false;

      if (!s3Exists) {
        return {success: false, error: 'File not found in S3'};
      }

      // Delete local file
      const result = await this.deleteLocalFile(record);

      if (result.success) {
        // Update database
        await DatabaseService.deleteRecord(recordId);
      }

      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get count of files eligible for deletion
   */
  async getEligibleDeletionCount(): Promise<number> {
    try {
      const records = await DatabaseService.getRecordsEligibleForDeletion();
      return records.length;
    } catch (error) {
      console.error('Error getting eligible deletion count:', error);
      return 0;
    }
  }

  /**
   * Preview files that will be deleted
   */
  async previewDeletions(): Promise<BackupRecord[]> {
    try {
      return await DatabaseService.getRecordsEligibleForDeletion();
    } catch (error) {
      console.error('Error previewing deletions:', error);
      return [];
    }
  }
}

export default new DeletionService();

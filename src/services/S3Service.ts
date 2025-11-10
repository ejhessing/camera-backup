import AWS from 'aws-sdk';
import RNFS from 'react-native-fs';
import {AWS_CONFIG, S3_CONFIG} from '../config/aws.config';
import {BackupRecord, UploadProgress} from '../types';

export interface UploadResult {
  success: boolean;
  s3Key?: string;
  s3Bucket?: string;
  error?: string;
}

type ProgressCallback = (progress: UploadProgress) => void;

class S3Service {
  private s3: AWS.S3 | null = null;
  private uploadCallbacks: Map<string, ProgressCallback> = new Map();

  /**
   * Initialize S3 client
   */
  init(): void {
    AWS.config.update({
      accessKeyId: AWS_CONFIG.accessKeyId,
      secretAccessKey: AWS_CONFIG.secretAccessKey,
      region: AWS_CONFIG.region,
    });

    this.s3 = new AWS.S3({
      apiVersion: '2006-03-01',
      region: AWS_CONFIG.region,
      maxRetries: S3_CONFIG.maxRetries,
      httpOptions: {
        timeout: S3_CONFIG.uploadTimeoutMs,
      },
    });
  }

  /**
   * Generate S3 key for a file
   */
  private generateS3Key(record: BackupRecord): string {
    const date = new Date(record.captureDate);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    // Organize by date: YYYY/MM/DD/filename
    return `backups/${year}/${month}/${day}/${record.id}_${record.filename}`;
  }

  /**
   * Read file as buffer
   */
  private async readFileAsBuffer(filePath: string): Promise<Buffer> {
    try {
      // Remove 'file://' prefix if present
      const cleanPath = filePath.replace('file://', '');

      // Read file as base64
      const base64Data = await RNFS.readFile(cleanPath, 'base64');

      // Convert base64 to buffer
      return Buffer.from(base64Data, 'base64');
    } catch (error) {
      console.error('Error reading file:', error);
      throw new Error(`Failed to read file: ${error}`);
    }
  }

  /**
   * Upload file to S3 with progress tracking
   */
  async uploadFile(
    record: BackupRecord,
    onProgress?: ProgressCallback,
  ): Promise<UploadResult> {
    if (!this.s3) {
      this.init();
    }

    if (!this.s3) {
      return {
        success: false,
        error: 'S3 client not initialized',
      };
    }

    const s3Key = this.generateS3Key(record);
    const bucket = AWS_CONFIG.bucket;

    try {
      // Check file size
      if (record.fileSize > S3_CONFIG.maxFileSize) {
        return {
          success: false,
          error: `File size exceeds maximum allowed size of ${S3_CONFIG.maxFileSize} bytes`,
        };
      }

      // Read file
      const fileBuffer = await this.readFileAsBuffer(record.localUri);

      // Determine content type
      const contentType = this.getContentType(record.filename);

      // Upload parameters
      const params: AWS.S3.PutObjectRequest = {
        Bucket: bucket,
        Key: s3Key,
        Body: fileBuffer,
        ContentType: contentType,
        ServerSideEncryption: 'AES256',
        Metadata: {
          originalFilename: record.filename,
          captureDate: String(record.captureDate),
          mediaType: record.mediaType,
          ...(record.metadata?.width && {width: String(record.metadata.width)}),
          ...(record.metadata?.height && {height: String(record.metadata.height)}),
        },
      };

      // Use multipart upload for large files
      if (record.fileSize > S3_CONFIG.multipartThreshold) {
        return await this.multipartUpload(params, record, onProgress);
      } else {
        return await this.simpleUpload(params, record, onProgress);
      }
    } catch (error) {
      console.error('Upload error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown upload error',
      };
    }
  }

  /**
   * Simple upload for smaller files
   */
  private async simpleUpload(
    params: AWS.S3.PutObjectRequest,
    record: BackupRecord,
    onProgress?: ProgressCallback,
  ): Promise<UploadResult> {
    return new Promise((resolve) => {
      if (!this.s3) {
        resolve({success: false, error: 'S3 client not initialized'});
        return;
      }

      const upload = this.s3.putObject(params);

      upload.on('httpUploadProgress', (progress) => {
        if (onProgress) {
          const progressData: UploadProgress = {
            id: record.id,
            filename: record.filename,
            progress: progress.total
              ? Math.round((progress.loaded / progress.total) * 100)
              : 0,
            bytesUploaded: progress.loaded,
            totalBytes: progress.total || record.fileSize,
          };
          onProgress(progressData);
        }
      });

      upload.send((err) => {
        if (err) {
          resolve({
            success: false,
            error: err.message,
          });
        } else {
          resolve({
            success: true,
            s3Key: params.Key,
            s3Bucket: params.Bucket,
          });
        }
      });
    });
  }

  /**
   * Multipart upload for larger files
   */
  private async multipartUpload(
    params: AWS.S3.PutObjectRequest,
    record: BackupRecord,
    onProgress?: ProgressCallback,
  ): Promise<UploadResult> {
    return new Promise((resolve) => {
      if (!this.s3) {
        resolve({success: false, error: 'S3 client not initialized'});
        return;
      }

      const upload = this.s3.upload(params, {
        partSize: S3_CONFIG.multipartThreshold,
        queueSize: 1, // Upload one part at a time to avoid memory issues
      });

      upload.on('httpUploadProgress', (progress) => {
        if (onProgress) {
          const progressData: UploadProgress = {
            id: record.id,
            filename: record.filename,
            progress: progress.total
              ? Math.round((progress.loaded / progress.total) * 100)
              : 0,
            bytesUploaded: progress.loaded,
            totalBytes: progress.total || record.fileSize,
          };
          onProgress(progressData);
        }
      });

      upload.send((err, data) => {
        if (err) {
          resolve({
            success: false,
            error: err.message,
          });
        } else {
          resolve({
            success: true,
            s3Key: params.Key,
            s3Bucket: params.Bucket,
          });
        }
      });
    });
  }

  /**
   * Upload with retry logic
   */
  async uploadWithRetry(
    record: BackupRecord,
    maxRetries: number = S3_CONFIG.maxRetries,
    onProgress?: ProgressCallback,
  ): Promise<UploadResult> {
    let lastError = '';

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (attempt > 0) {
        // Wait before retrying with exponential backoff
        const delay =
          S3_CONFIG.retryDelayMs * Math.pow(S3_CONFIG.retryBackoffMultiplier, attempt - 1);
        await this.delay(delay);
        console.log(`Retrying upload for ${record.filename}, attempt ${attempt + 1}`);
      }

      const result = await this.uploadFile(record, onProgress);

      if (result.success) {
        return result;
      }

      lastError = result.error || 'Unknown error';
    }

    return {
      success: false,
      error: `Upload failed after ${maxRetries + 1} attempts: ${lastError}`,
    };
  }

  /**
   * Check if file exists in S3
   */
  async fileExists(s3Key: string): Promise<boolean> {
    if (!this.s3) {
      this.init();
    }

    if (!this.s3) {
      return false;
    }

    try {
      await this.s3
        .headObject({
          Bucket: AWS_CONFIG.bucket,
          Key: s3Key,
        })
        .promise();
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get presigned URL for a file (for viewing)
   */
  async getPresignedUrl(s3Key: string, expiresIn: number = 3600): Promise<string | null> {
    if (!this.s3) {
      this.init();
    }

    if (!this.s3) {
      return null;
    }

    try {
      const url = await this.s3.getSignedUrlPromise('getObject', {
        Bucket: AWS_CONFIG.bucket,
        Key: s3Key,
        Expires: expiresIn,
      });
      return url;
    } catch (error) {
      console.error('Error generating presigned URL:', error);
      return null;
    }
  }

  /**
   * Delete file from S3
   */
  async deleteFile(s3Key: string): Promise<boolean> {
    if (!this.s3) {
      this.init();
    }

    if (!this.s3) {
      return false;
    }

    try {
      await this.s3
        .deleteObject({
          Bucket: AWS_CONFIG.bucket,
          Key: s3Key,
        })
        .promise();
      return true;
    } catch (error) {
      console.error('Error deleting file from S3:', error);
      return false;
    }
  }

  /**
   * Get content type based on file extension
   */
  private getContentType(filename: string): string {
    const ext = filename.toLowerCase().split('.').pop();

    const mimeTypes: {[key: string]: string} = {
      // Images
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      bmp: 'image/bmp',
      webp: 'image/webp',
      heic: 'image/heic',
      heif: 'image/heif',

      // Videos
      mp4: 'video/mp4',
      mov: 'video/quicktime',
      avi: 'video/x-msvideo',
      mkv: 'video/x-matroska',
      webm: 'video/webm',
      m4v: 'video/x-m4v',
    };

    return mimeTypes[ext || ''] || 'application/octet-stream';
  }

  /**
   * Delay helper
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export default new S3Service();

import {AWSConfig} from '../types';

/**
 * AWS Configuration
 *
 * IMPORTANT: For production, these values should be:
 * 1. Stored in environment variables (.env file)
 * 2. Never committed to version control
 * 3. Use AWS Cognito for user-specific credentials
 * 4. Implement IAM roles with minimum required permissions
 *
 * For development/testing purposes, you can set these values here,
 * but make sure to replace them with proper credential management.
 */

export const AWS_CONFIG: AWSConfig = {
  accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'YOUR_ACCESS_KEY_ID',
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'YOUR_SECRET_ACCESS_KEY',
  region: process.env.AWS_REGION || 'us-east-1',
  bucket: process.env.AWS_S3_BUCKET || 'your-camera-backup-bucket',
};

/**
 * S3 Upload Configuration
 */
export const S3_CONFIG = {
  // Maximum file size in bytes (500 MB)
  maxFileSize: 500 * 1024 * 1024,

  // Multipart upload threshold (10 MB)
  multipartThreshold: 10 * 1024 * 1024,

  // Concurrent uploads
  maxConcurrentUploads: 3,

  // Retry configuration
  maxRetries: 3,
  retryDelayMs: 1000,
  retryBackoffMultiplier: 2,

  // Timeout configuration
  uploadTimeoutMs: 300000, // 5 minutes
};

/**
 * Required S3 Bucket Policy (for documentation):
 *
 * {
 *   "Version": "2012-10-17",
 *   "Statement": [
 *     {
 *       "Effect": "Allow",
 *       "Principal": {
 *         "AWS": "arn:aws:iam::YOUR_ACCOUNT_ID:user/camera-backup-app"
 *       },
 *       "Action": [
 *         "s3:PutObject",
 *         "s3:GetObject",
 *         "s3:DeleteObject",
 *         "s3:ListBucket"
 *       ],
 *       "Resource": [
 *         "arn:aws:s3:::your-camera-backup-bucket/*",
 *         "arn:aws:s3:::your-camera-backup-bucket"
 *       ]
 *     }
 *   ]
 * }
 *
 * Required IAM Policy:
 *
 * {
 *   "Version": "2012-10-17",
 *   "Statement": [
 *     {
 *       "Effect": "Allow",
 *       "Action": [
 *         "s3:PutObject",
 *         "s3:GetObject",
 *         "s3:DeleteObject",
 *         "s3:ListBucket"
 *       ],
 *       "Resource": [
 *         "arn:aws:s3:::your-camera-backup-bucket/*",
 *         "arn:aws:s3:::your-camera-backup-bucket"
 *       ]
 *     }
 *   ]
 * }
 */

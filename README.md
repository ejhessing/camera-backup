# Camera Backup - React Native Photo/Video Backup App

A React Native application that automatically backs up your photos and videos to a private AWS S3 bucket, then deletes them locally after 30 days (configurable).

## Features

- Automatic photo and video backup to AWS S3
- Configurable retention period (default: 30 days)
- WiFi-only upload option
- Background monitoring and upload
- Upload queue management with retry logic
- Local deletion after successful S3 backup
- Upload history and status tracking
- Push notifications for upload status
- Image compression option
- Secure storage with S3 encryption

## Prerequisites

- Node.js >= 18
- React Native development environment set up
- AWS Account with S3 access
- iOS: Xcode 14+ and CocoaPods
- Android: Android Studio and SDK

## Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd camera-backup
```

### 2. Install Dependencies

```bash
npm install
```

### 3. iOS Setup

```bash
cd ios
pod install
cd ..
```

Configure Info.plist:
- Copy `ios/Info.plist.example` to your project's Info.plist
- Ensure photo library permissions are properly configured

### 4. Android Setup

Configure AndroidManifest.xml:
- Copy `android/app/src/main/AndroidManifest.xml.example` to `android/app/src/main/AndroidManifest.xml`
- Ensure all required permissions are included

## AWS Configuration

### Step 1: Create S3 Bucket

1. Log into AWS Console
2. Navigate to S3
3. Click "Create bucket"
4. Configure:
   - Bucket name: `your-camera-backup-bucket` (must be globally unique)
   - Region: Choose your preferred region
   - Block all public access: ✓ Enabled
   - Bucket Versioning: Optional
   - Default encryption: Enable with SSE-S3

### Step 2: Create IAM User

1. Navigate to IAM in AWS Console
2. Click "Users" → "Add users"
3. User name: `camera-backup-app`
4. Access type: Programmatic access
5. Attach policies: Create custom policy (see below)
6. Save Access Key ID and Secret Access Key

### Step 3: IAM Policy

Create a custom policy with the following JSON:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::your-camera-backup-bucket/*",
        "arn:aws:s3:::your-camera-backup-bucket"
      ]
    }
  ]
}
```

Replace `your-camera-backup-bucket` with your actual bucket name.

### Step 4: S3 Bucket Policy (Optional but Recommended)

Add this bucket policy to restrict access to only your IAM user:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "AWS": "arn:aws:iam::YOUR_ACCOUNT_ID:user/camera-backup-app"
      },
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::your-camera-backup-bucket/*",
        "arn:aws:s3:::your-camera-backup-bucket"
      ]
    }
  ]
}
```

Replace `YOUR_ACCOUNT_ID` with your AWS account ID.

### Step 5: Configure App Credentials

**IMPORTANT: Never commit credentials to version control!**

#### Option 1: Environment Variables (Recommended)

Create a `.env` file in the project root:

```env
AWS_ACCESS_KEY_ID=your_access_key_id
AWS_SECRET_ACCESS_KEY=your_secret_access_key
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-camera-backup-bucket
```

Add `.env` to `.gitignore` (already included).

#### Option 2: Direct Configuration (Development Only)

Edit `src/config/aws.config.ts`:

```typescript
export const AWS_CONFIG: AWSConfig = {
  accessKeyId: 'YOUR_ACCESS_KEY_ID',
  secretAccessKey: 'YOUR_SECRET_ACCESS_KEY',
  region: 'us-east-1',
  bucket: 'your-camera-backup-bucket',
};
```

## Running the App

### iOS

```bash
npm run ios
```

### Android

```bash
npm run android
```

## App Usage

### First Launch

1. Grant photo library permissions when prompted
2. The app will scan for existing photos/videos
3. Uploads will begin automatically (if auto-backup is enabled)

### Dashboard

- View backup statistics
- See storage saved on device
- Check pending/failed uploads
- Trigger manual backup

### Settings

- **WiFi Only**: Enable to upload only on WiFi
- **Auto Backup**: Enable automatic backup of new photos
- **Compress Images**: Compress images before upload to save bandwidth
- **Retention Period**: Set how many days before local deletion (1-365 days)
- **Notifications**: Enable/disable upload notifications

### Upload History

- View all backup records
- Filter by status (All, Completed, Pending, Failed)
- See detailed information for each file
- Retry failed uploads

## Background Tasks

The app automatically runs three background tasks:

1. **Photo Monitor** (every 15 minutes): Scans for new photos/videos
2. **Upload Processor** (every 30 minutes): Processes upload queue
3. **Deletion Check** (daily): Deletes files eligible for deletion

## Security Best Practices

### Production Deployment

1. **Use AWS Cognito**: Implement Cognito for user-specific credentials instead of shared IAM user
2. **Implement Client-Side Encryption**: Encrypt files before upload
3. **Enable MFA**: Enable MFA on AWS account
4. **Rotate Credentials**: Regularly rotate AWS access keys
5. **Use AWS Secrets Manager**: Store credentials in AWS Secrets Manager
6. **Implement Certificate Pinning**: Pin SSL certificates to prevent MITM attacks
7. **Enable S3 Versioning**: Enable versioning on S3 bucket for data recovery
8. **Configure S3 Lifecycle Policies**: Automatically transition old files to cheaper storage classes

### Recommended S3 Bucket Configuration

- Block all public access: ✓
- Server-side encryption: AES-256 or KMS
- Versioning: Enabled
- Object Lock: Optional (for compliance)
- Lifecycle rules: Transition to Glacier after X days
- Access logging: Enabled

## Troubleshooting

### Uploads Not Starting

1. Check network connection
2. Verify WiFi-only setting if on cellular
3. Check photo library permissions
4. Review app logs for errors

### Background Tasks Not Running

- **iOS**: Ensure background fetch is enabled in capabilities
- **Android**: Check battery optimization settings
- Verify background task permissions

### Upload Failures

1. Check AWS credentials
2. Verify S3 bucket permissions
3. Check network connectivity
4. Review error messages in Upload History

### Photos Not Deleting

1. Verify files are successfully uploaded to S3
2. Check retention period setting
3. Ensure app has permission to delete photos
4. Check deletion check task is running

## Architecture

### Services

- **DatabaseService**: SQLite database management for tracking uploads
- **S3Service**: AWS S3 upload/download operations
- **UploadQueueService**: Queue management and upload orchestration
- **PhotoMonitorService**: Monitors camera roll for new media
- **DeletionService**: Handles local file deletion after retention period
- **BackgroundTaskService**: Manages background task scheduling
- **NotificationService**: Push notification management
- **PermissionsService**: Permission handling for iOS and Android

### Data Flow

1. PhotoMonitorService detects new photo/video
2. Record created in SQLite database (status: PENDING)
3. UploadQueueService picks up pending records
4. S3Service uploads file to S3
5. Record updated (status: COMPLETED, deletion_eligible_date set)
6. After retention period, DeletionService deletes local file
7. Record removed from database

## Project Structure

```
camera-backup/
├── src/
│   ├── components/       # Reusable UI components
│   ├── config/          # Configuration files
│   ├── context/         # React Context providers
│   ├── screens/         # Screen components
│   ├── services/        # Business logic services
│   ├── types/           # TypeScript type definitions
│   └── utils/           # Utility functions
├── ios/                 # iOS-specific code
├── android/             # Android-specific code
├── App.tsx             # Main app component
└── index.js            # App entry point
```

## Testing

### Manual Testing Checklist

- [ ] Photo library permission request
- [ ] New photo detection
- [ ] Upload to S3
- [ ] Upload progress tracking
- [ ] Failed upload retry
- [ ] WiFi-only mode
- [ ] Background uploads
- [ ] Local deletion after retention period
- [ ] Push notifications
- [ ] Settings persistence
- [ ] Upload history display

### Testing Retention Period

For testing, set retention period to 1 day or less in Settings, then:

1. Upload a test photo
2. Wait for retention period
3. Run deletion check manually or wait for scheduled task
4. Verify photo is deleted from device but remains in S3

## Known Limitations

1. **iOS Limited Photo Access**: If user selects limited photos, only those will be backed up
2. **Background Task Frequency**: iOS/Android limit background task frequency
3. **Large Files**: Very large videos may take time to upload
4. **Network Interruptions**: Uploads may fail if network is unstable (retry logic handles this)

## Future Enhancements

- [ ] End-to-end encryption
- [ ] Selective backup (choose specific albums)
- [ ] Download backed-up files
- [ ] Multiple S3 bucket support
- [ ] AWS Cognito integration
- [ ] Backup verification/checksums
- [ ] Cloud-to-cloud migration
- [ ] Shared family backups

## License

MIT

## Support

For issues and feature requests, please create an issue in the repository.

## Disclaimer

This app handles sensitive personal data (photos/videos). Use at your own risk. Ensure proper AWS security configurations are in place. The developers are not responsible for data loss or unauthorized access to your AWS resources.

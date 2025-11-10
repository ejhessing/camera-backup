# Setup Guide

This guide will walk you through setting up the Camera Backup app from scratch.

## Prerequisites

### Development Environment

1. **Node.js**: Install Node.js 18 or higher
   ```bash
   node --version  # Should be >= 18
   ```

2. **Watchman** (for macOS/Linux):
   ```bash
   brew install watchman
   ```

3. **React Native CLI**:
   ```bash
   npm install -g react-native-cli
   ```

### iOS Development (macOS only)

1. **Xcode**: Install from Mac App Store (Xcode 14+)
2. **Xcode Command Line Tools**:
   ```bash
   xcode-select --install
   ```
3. **CocoaPods**:
   ```bash
   sudo gem install cocoapods
   ```

### Android Development

1. **Android Studio**: Download from https://developer.android.com/studio
2. **Android SDK**: Install via Android Studio
   - SDK Platform: Android 13 (API 33)
   - Build Tools: 33.0.0
3. **Environment Variables**: Add to `~/.bash_profile` or `~/.zshrc`:
   ```bash
   export ANDROID_HOME=$HOME/Library/Android/sdk
   export PATH=$PATH:$ANDROID_HOME/emulator
   export PATH=$PATH:$ANDROID_HOME/platform-tools
   ```

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Install iOS Pods

```bash
cd ios
pod install
cd ..
```

### 3. Configure AWS

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` and add your AWS credentials:

```env
AWS_ACCESS_KEY_ID=your_actual_key_here
AWS_SECRET_ACCESS_KEY=your_actual_secret_here
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-bucket-name
```

### 4. Run the App

**iOS:**
```bash
npm run ios
```

**Android:**
```bash
npm run android
```

## AWS Setup (Detailed)

### Create S3 Bucket

1. Go to AWS Console → S3
2. Click "Create bucket"
3. Settings:
   - **Bucket name**: `my-camera-backup-bucket` (must be unique)
   - **Region**: Your preferred region
   - **Block all public access**: ✓ Checked
   - **Bucket Versioning**: Optional
   - **Encryption**: Enable SSE-S3

### Create IAM User

1. Go to AWS Console → IAM
2. Click "Users" → "Create user"
3. User name: `camera-backup-app`
4. Select "Programmatic access"
5. Click "Next"

### Attach Policy

Create inline policy with this JSON:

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
        "arn:aws:s3:::my-camera-backup-bucket/*",
        "arn:aws:s3:::my-camera-backup-bucket"
      ]
    }
  ]
}
```

Replace `my-camera-backup-bucket` with your bucket name.

### Save Credentials

After creating the user, save:
- Access Key ID
- Secret Access Key

Add these to your `.env` file.

## Platform-Specific Configuration

### iOS Configuration

1. Open `ios/CameraBackup.xcworkspace` in Xcode
2. Select your project in the navigator
3. Under "Signing & Capabilities":
   - Select your Team
   - Ensure "Automatically manage signing" is checked
4. Add Background Modes capability:
   - Background fetch
   - Background processing
5. Ensure Info.plist has:
   ```xml
   <key>NSPhotoLibraryUsageDescription</key>
   <string>This app needs access to backup your photos</string>
   ```

### Android Configuration

1. Ensure `android/app/src/main/AndroidManifest.xml` has:
   ```xml
   <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
   <uses-permission android:name="android.permission.READ_MEDIA_VIDEO" />
   ```

2. For testing on physical device, enable USB debugging:
   - Settings → About phone → Tap "Build number" 7 times
   - Settings → Developer options → Enable USB debugging

## Troubleshooting

### iOS

**Issue**: Pod install fails
```bash
cd ios
pod deintegrate
pod cache clean --all
pod install
```

**Issue**: Build fails
- Clean build folder: Xcode → Product → Clean Build Folder
- Delete derived data: `rm -rf ~/Library/Developer/Xcode/DerivedData`

### Android

**Issue**: Build fails
```bash
cd android
./gradlew clean
cd ..
```

**Issue**: Metro bundler cache issues
```bash
npm start -- --reset-cache
```

### General

**Issue**: Module not found errors
```bash
rm -rf node_modules
npm install
```

**Issue**: Watchman errors
```bash
watchman watch-del-all
```

## Testing

### Test on Simulator/Emulator

**iOS Simulator:**
```bash
npm run ios -- --simulator="iPhone 14 Pro"
```

**Android Emulator:**
1. Open Android Studio → AVD Manager
2. Create/Start an emulator
3. Run: `npm run android`

### Test on Physical Device

**iOS:**
1. Connect iPhone via USB
2. Select device in Xcode
3. Run: `npm run ios --device`

**Android:**
1. Enable USB debugging on device
2. Connect via USB
3. Run: `adb devices` to verify
4. Run: `npm run android`

## Next Steps

After setup:

1. Grant photo library permissions
2. Add test photos to device
3. Trigger manual backup from Dashboard
4. Verify uploads in S3 console
5. Check upload history in app

## Getting Help

- Review logs: `npx react-native log-ios` or `npx react-native log-android`
- Check AWS CloudWatch for S3 errors
- Review README.md for full documentation

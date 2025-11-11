import {Platform, Alert, Linking} from 'react-native';
import {
  PERMISSIONS,
  RESULTS,
  Permission,
  check,
  request,
  openSettings,
} from 'react-native-permissions';

export enum PermissionStatus {
  GRANTED = 'granted',
  DENIED = 'denied',
  BLOCKED = 'blocked',
  LIMITED = 'limited',
  UNAVAILABLE = 'unavailable',
}

class PermissionsService {
  /**
   * Get the appropriate photo library permission for the platform
   */
  private getPhotoLibraryPermission(): Permission {
    if (Platform.OS === 'ios') {
      // iOS 14+ uses PHOTO_LIBRARY permission
      return PERMISSIONS.IOS.PHOTO_LIBRARY;
    } else {
      // Android 13+ (API 33) uses READ_MEDIA_IMAGES and READ_MEDIA_VIDEO
      // For older Android versions, use READ_EXTERNAL_STORAGE
      if (Platform.Version >= 33) {
        return PERMISSIONS.ANDROID.READ_MEDIA_IMAGES;
      } else {
        return PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE;
      }
    }
  }

  /**
   * Get video permission for Android 13+
   */
  private getVideoPermission(): Permission | null {
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      return PERMISSIONS.ANDROID.READ_MEDIA_VIDEO;
    }
    return null;
  }

  /**
   * Map react-native-permissions result to our PermissionStatus
   */
  private mapPermissionResult(result: string): PermissionStatus {
    switch (result) {
      case RESULTS.GRANTED:
        return PermissionStatus.GRANTED;
      case RESULTS.DENIED:
        return PermissionStatus.DENIED;
      case RESULTS.BLOCKED:
        return PermissionStatus.BLOCKED;
      case RESULTS.LIMITED:
        return PermissionStatus.LIMITED;
      case RESULTS.UNAVAILABLE:
        return PermissionStatus.UNAVAILABLE;
      default:
        return PermissionStatus.UNAVAILABLE;
    }
  }

  /**
   * Check photo library permission status
   */
  async checkPhotoLibraryPermission(): Promise<PermissionStatus> {
    try {
      const permission = this.getPhotoLibraryPermission();
      const result = await check(permission);
      return this.mapPermissionResult(result);
    } catch (error) {
      console.error('Error checking photo library permission:', error);
      return PermissionStatus.UNAVAILABLE;
    }
  }

  /**
   * Request photo library permission
   */
  async requestPhotoLibraryPermission(): Promise<PermissionStatus> {
    try {
      const permission = this.getPhotoLibraryPermission();
      const result = await request(permission);
      const status = this.mapPermissionResult(result);

      // On Android 13+, also request video permission
      if (Platform.OS === 'android' && Platform.Version >= 33) {
        const videoPermission = this.getVideoPermission();
        if (videoPermission) {
          await request(videoPermission);
        }
      }

      return status;
    } catch (error) {
      console.error('Error requesting photo library permission:', error);
      return PermissionStatus.UNAVAILABLE;
    }
  }

  /**
   * Request all necessary permissions
   */
  async requestAllPermissions(): Promise<{
    photoLibrary: PermissionStatus;
  }> {
    const photoLibrary = await this.requestPhotoLibraryPermission();

    return {
      photoLibrary,
    };
  }

  /**
   * Check if all permissions are granted
   */
  async hasAllPermissions(): Promise<boolean> {
    const photoLibrary = await this.checkPhotoLibraryPermission();

    // LIMITED permission on iOS is acceptable (user selected photos)
    return (
      photoLibrary === PermissionStatus.GRANTED ||
      photoLibrary === PermissionStatus.LIMITED
    );
  }

  /**
   * Show alert and open settings if permission is blocked
   */
  async handleBlockedPermission(permissionName: string): Promise<void> {
    Alert.alert(
      'Permission Required',
      `${permissionName} permission is required for this app to work. Please enable it in Settings.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Open Settings',
          onPress: () => openSettings(),
        },
      ],
    );
  }

  /**
   * Request permissions with user-friendly error handling
   */
  async requestPermissionsWithUI(): Promise<boolean> {
    const status = await this.checkPhotoLibraryPermission();

    if (status === PermissionStatus.GRANTED || status === PermissionStatus.LIMITED) {
      return true;
    }

    if (status === PermissionStatus.BLOCKED) {
      await this.handleBlockedPermission('Photo Library');
      return false;
    }

    const newStatus = await this.requestPhotoLibraryPermission();

    if (newStatus === PermissionStatus.GRANTED || newStatus === PermissionStatus.LIMITED) {
      return true;
    }

    if (newStatus === PermissionStatus.BLOCKED) {
      await this.handleBlockedPermission('Photo Library');
    } else if (newStatus === PermissionStatus.DENIED) {
      Alert.alert(
        'Permission Denied',
        'Photo library permission is required to backup your photos and videos.',
        [{text: 'OK'}],
      );
    }

    return false;
  }

  /**
   * Get permission status description
   */
  getPermissionStatusDescription(status: PermissionStatus): string {
    switch (status) {
      case PermissionStatus.GRANTED:
        return 'Full access granted';
      case PermissionStatus.LIMITED:
        return 'Limited access (selected photos only)';
      case PermissionStatus.DENIED:
        return 'Permission denied';
      case PermissionStatus.BLOCKED:
        return 'Permission blocked - please enable in Settings';
      case PermissionStatus.UNAVAILABLE:
        return 'Permission unavailable';
      default:
        return 'Unknown status';
    }
  }
}

export default new PermissionsService();

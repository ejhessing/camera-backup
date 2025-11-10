import PushNotification, {Importance} from 'react-native-push-notification';
import {Platform} from 'react-native';
import {APP_CONSTANTS} from '../config/app.config';

export interface NotificationOptions {
  id?: string | number;
  title: string;
  message: string;
  channelId?: string;
  progress?: number;
  ongoing?: boolean;
  autoCancel?: boolean;
}

class NotificationService {
  private isInitialized = false;

  /**
   * Initialize notification service
   */
  init(): void {
    if (this.isInitialized) {
      return;
    }

    // Configure push notifications
    PushNotification.configure({
      onRegister: function (token) {
        console.log('Notification token:', token);
      },

      onNotification: function (notification) {
        console.log('Notification:', notification);
      },

      permissions: {
        alert: true,
        badge: true,
        sound: true,
      },

      popInitialNotification: true,
      requestPermissions: Platform.OS === 'ios',
    });

    // Create notification channels (Android)
    if (Platform.OS === 'android') {
      this.createChannels();
    }

    this.isInitialized = true;
    console.log('Notification service initialized');
  }

  /**
   * Create notification channels for Android
   */
  private createChannels(): void {
    PushNotification.createChannel(
      {
        channelId: APP_CONSTANTS.NOTIFICATION_CHANNELS.UPLOAD_PROGRESS,
        channelName: 'Upload Progress',
        channelDescription: 'Shows upload progress notifications',
        importance: Importance.LOW,
        vibrate: false,
        playSound: false,
      },
      (created) => console.log(`Channel "Upload Progress" created: ${created}`),
    );

    PushNotification.createChannel(
      {
        channelId: APP_CONSTANTS.NOTIFICATION_CHANNELS.UPLOAD_COMPLETE,
        channelName: 'Upload Complete',
        channelDescription: 'Shows when uploads are completed',
        importance: Importance.DEFAULT,
        vibrate: true,
        playSound: true,
      },
      (created) => console.log(`Channel "Upload Complete" created: ${created}`),
    );

    PushNotification.createChannel(
      {
        channelId: APP_CONSTANTS.NOTIFICATION_CHANNELS.UPLOAD_ERROR,
        channelName: 'Upload Errors',
        channelDescription: 'Shows upload error notifications',
        importance: Importance.HIGH,
        vibrate: true,
        playSound: true,
      },
      (created) => console.log(`Channel "Upload Errors" created: ${created}`),
    );

    PushNotification.createChannel(
      {
        channelId: APP_CONSTANTS.NOTIFICATION_CHANNELS.DELETION,
        channelName: 'File Deletion',
        channelDescription: 'Shows when files are deleted from device',
        importance: Importance.DEFAULT,
        vibrate: false,
        playSound: false,
      },
      (created) => console.log(`Channel "File Deletion" created: ${created}`),
    );
  }

  /**
   * Show a notification
   */
  showNotification(options: NotificationOptions): void {
    if (!this.isInitialized) {
      this.init();
    }

    PushNotification.localNotification({
      id: options.id,
      channelId: options.channelId || APP_CONSTANTS.NOTIFICATION_CHANNELS.UPLOAD_PROGRESS,
      title: options.title,
      message: options.message,
      autoCancel: options.autoCancel !== undefined ? options.autoCancel : true,
      ongoing: options.ongoing || false,
      playSound: false,
      vibrate: false,
      ...(options.progress !== undefined && {
        progress: {
          max: 100,
          current: options.progress,
          indeterminate: false,
        },
      }),
    });
  }

  /**
   * Show upload progress notification
   */
  showUploadProgress(filename: string, progress: number, id?: string | number): void {
    this.showNotification({
      id: id || 'upload_progress',
      title: 'Uploading Photos',
      message: `${filename} - ${progress}%`,
      channelId: APP_CONSTANTS.NOTIFICATION_CHANNELS.UPLOAD_PROGRESS,
      progress,
      ongoing: true,
      autoCancel: false,
    });
  }

  /**
   * Show upload complete notification
   */
  showUploadComplete(count: number): void {
    this.showNotification({
      title: 'Upload Complete',
      message: `Successfully backed up ${count} ${count === 1 ? 'file' : 'files'}`,
      channelId: APP_CONSTANTS.NOTIFICATION_CHANNELS.UPLOAD_COMPLETE,
    });
  }

  /**
   * Show upload error notification
   */
  showUploadError(filename: string, error: string): void {
    this.showNotification({
      title: 'Upload Failed',
      message: `Failed to upload ${filename}: ${error}`,
      channelId: APP_CONSTANTS.NOTIFICATION_CHANNELS.UPLOAD_ERROR,
    });
  }

  /**
   * Show deletion notification
   */
  showDeletionNotification(count: number): void {
    this.showNotification({
      title: 'Files Deleted',
      message: `Removed ${count} backed-up ${count === 1 ? 'file' : 'files'} from device`,
      channelId: APP_CONSTANTS.NOTIFICATION_CHANNELS.DELETION,
    });
  }

  /**
   * Cancel a notification
   */
  cancelNotification(id: string | number): void {
    PushNotification.cancelLocalNotification(id);
  }

  /**
   * Cancel all notifications
   */
  cancelAllNotifications(): void {
    PushNotification.cancelAllLocalNotifications();
  }

  /**
   * Request notification permissions (iOS)
   */
  async requestPermissions(): Promise<void> {
    if (Platform.OS === 'ios') {
      PushNotification.requestPermissions();
    }
  }
}

export default new NotificationService();

import BackgroundFetch from 'react-native-background-fetch';
import PhotoMonitorService from './PhotoMonitorService';
import UploadQueueService from './UploadQueueService';
import DeletionService from './DeletionService';
import NotificationService from './NotificationService';
import {APP_CONSTANTS} from '../config/app.config';

class BackgroundTaskService {
  private isInitialized = false;

  /**
   * Initialize background tasks
   */
  async init(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      // Configure BackgroundFetch
      await BackgroundFetch.configure(
        {
          minimumFetchInterval: 15, // Minutes (minimum is 15)
          stopOnTerminate: false,
          startOnBoot: true,
          enableHeadless: true,
          requiresBatteryNotLow: false,
          requiresCharging: false,
          requiresDeviceIdle: false,
          requiresStorageNotLow: true,
        },
        async (taskId) => {
          console.log('[BackgroundFetch] Task:', taskId);
          await this.handleBackgroundTask(taskId);
          BackgroundFetch.finish(taskId);
        },
        (taskId) => {
          console.log('[BackgroundFetch] Task timeout:', taskId);
          BackgroundFetch.finish(taskId);
        },
      );

      // Schedule specific tasks
      await this.scheduleTasks();

      this.isInitialized = true;
      console.log('Background tasks initialized');
    } catch (error) {
      console.error('Error initializing background tasks:', error);
      throw error;
    }
  }

  /**
   * Schedule periodic tasks
   */
  private async scheduleTasks(): Promise<void> {
    try {
      // Photo monitoring task (every 15 minutes)
      await BackgroundFetch.scheduleTask({
        taskId: APP_CONSTANTS.BACKGROUND_TASKS.PHOTO_MONITOR,
        delay: 0, // Start immediately
        periodic: true,
        forceAlarmManager: true,
        stopOnTerminate: false,
        startOnBoot: true,
      });

      // Upload processor task (every 30 minutes)
      await BackgroundFetch.scheduleTask({
        taskId: APP_CONSTANTS.BACKGROUND_TASKS.UPLOAD_PROCESSOR,
        delay: 1000, // 1 second delay
        periodic: true,
        forceAlarmManager: true,
        stopOnTerminate: false,
        startOnBoot: true,
      });

      // Deletion check task (daily)
      await BackgroundFetch.scheduleTask({
        taskId: APP_CONSTANTS.BACKGROUND_TASKS.DELETION_CHECK,
        delay: 5000, // 5 seconds delay
        periodic: true,
        forceAlarmManager: true,
        stopOnTerminate: false,
        startOnBoot: true,
      });

      console.log('Background tasks scheduled');
    } catch (error) {
      console.error('Error scheduling background tasks:', error);
    }
  }

  /**
   * Handle background task execution
   */
  private async handleBackgroundTask(taskId: string): Promise<void> {
    console.log(`Handling background task: ${taskId}`);

    try {
      switch (taskId) {
        case APP_CONSTANTS.BACKGROUND_TASKS.PHOTO_MONITOR:
          await this.handlePhotoMonitorTask();
          break;

        case APP_CONSTANTS.BACKGROUND_TASKS.UPLOAD_PROCESSOR:
          await this.handleUploadProcessorTask();
          break;

        case APP_CONSTANTS.BACKGROUND_TASKS.DELETION_CHECK:
          await this.handleDeletionCheckTask();
          break;

        default:
          console.log(`Unknown task: ${taskId}`);
      }
    } catch (error) {
      console.error(`Error handling task ${taskId}:`, error);
    }
  }

  /**
   * Handle photo monitor task
   */
  private async handlePhotoMonitorTask(): Promise<void> {
    try {
      console.log('Running photo monitor task...');
      const newMediaCount = await PhotoMonitorService.scanForNewMedia();

      if (newMediaCount > 0) {
        await NotificationService.showNotification({
          title: 'New Media Found',
          message: `Found ${newMediaCount} new ${newMediaCount === 1 ? 'item' : 'items'} to backup`,
          channelId: APP_CONSTANTS.NOTIFICATION_CHANNELS.UPLOAD_PROGRESS,
        });

        // Trigger upload processing
        await UploadQueueService.processQueue();
      }

      console.log('Photo monitor task complete');
    } catch (error) {
      console.error('Error in photo monitor task:', error);
    }
  }

  /**
   * Handle upload processor task
   */
  private async handleUploadProcessorTask(): Promise<void> {
    try {
      console.log('Running upload processor task...');
      await UploadQueueService.processQueue();
      console.log('Upload processor task complete');
    } catch (error) {
      console.error('Error in upload processor task:', error);
    }
  }

  /**
   * Handle deletion check task
   */
  private async handleDeletionCheckTask(): Promise<void> {
    try {
      console.log('Running deletion check task...');
      const result = await DeletionService.processEligibleDeletions();

      if (result.deleted > 0) {
        await NotificationService.showNotification({
          title: 'Local Files Deleted',
          message: `Deleted ${result.deleted} backed-up ${result.deleted === 1 ? 'file' : 'files'} from device`,
          channelId: APP_CONSTANTS.NOTIFICATION_CHANNELS.DELETION,
        });
      }

      if (result.failed > 0) {
        console.warn(`Failed to delete ${result.failed} files`);
      }

      console.log('Deletion check task complete');
    } catch (error) {
      console.error('Error in deletion check task:', error);
    }
  }

  /**
   * Manually trigger photo scan
   */
  async triggerPhotoScan(): Promise<void> {
    await this.handlePhotoMonitorTask();
  }

  /**
   * Manually trigger upload processing
   */
  async triggerUploadProcessing(): Promise<void> {
    await this.handleUploadProcessorTask();
  }

  /**
   * Manually trigger deletion check
   */
  async triggerDeletionCheck(): Promise<void> {
    await this.handleDeletionCheckTask();
  }

  /**
   * Stop background tasks
   */
  async stop(): Promise<void> {
    try {
      await BackgroundFetch.stop();
      this.isInitialized = false;
      console.log('Background tasks stopped');
    } catch (error) {
      console.error('Error stopping background tasks:', error);
    }
  }

  /**
   * Get background task status
   */
  async getStatus(): Promise<number> {
    try {
      return await BackgroundFetch.status();
    } catch (error) {
      console.error('Error getting background task status:', error);
      return -1;
    }
  }
}

export default new BackgroundTaskService();

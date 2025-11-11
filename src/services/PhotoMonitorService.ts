import {CameraRoll} from '@react-native-camera-roll/camera-roll';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RNFS from 'react-native-fs';
import {v4 as uuidv4} from 'react-native-get-random-values';
import DatabaseService from './DatabaseService';
import {MediaAsset, BackupRecord, UploadStatus, MediaType} from '../types';
import {APP_CONSTANTS} from '../config/app.config';

class PhotoMonitorService {
  private lastSyncTimestamp: number = 0;

  /**
   * Initialize the service
   */
  async init(): Promise<void> {
    // Load last sync timestamp
    const lastSyncStr = await AsyncStorage.getItem(APP_CONSTANTS.STORAGE_KEYS.LAST_SYNC);
    if (lastSyncStr) {
      this.lastSyncTimestamp = parseInt(lastSyncStr, 10);
    }
  }

  /**
   * Scan for new photos and videos
   */
  async scanForNewMedia(): Promise<number> {
    try {
      console.log('Scanning for new media...');

      // Get photos and videos from camera roll
      const photos = await this.getPhotosFromCameraRoll();
      const videos = await this.getVideosFromCameraRoll();

      const allMedia = [...photos, ...videos];
      console.log(`Found ${allMedia.length} total media items`);

      // Filter new media
      const newMedia = await this.filterNewMedia(allMedia);
      console.log(`${newMedia.length} new items to backup`);

      // Add new media to backup queue
      for (const media of newMedia) {
        await this.addToBackupQueue(media);
      }

      // Update last sync timestamp
      this.lastSyncTimestamp = Date.now();
      await AsyncStorage.setItem(
        APP_CONSTANTS.STORAGE_KEYS.LAST_SYNC,
        String(this.lastSyncTimestamp),
      );

      return newMedia.length;
    } catch (error) {
      console.error('Error scanning for new media:', error);
      throw error;
    }
  }

  /**
   * Get photos from camera roll
   */
  private async getPhotosFromCameraRoll(): Promise<MediaAsset[]> {
    try {
      const result = await CameraRoll.getPhotos({
        first: 1000, // Fetch in batches
        assetType: 'Photos',
        include: ['filename', 'fileSize', 'location', 'imageSize'],
      });

      return result.edges.map((edge) => {
        const node = edge.node;
        return {
          id: node.id || uuidv4(),
          uri: node.image.uri,
          filename: node.image.filename || `photo_${Date.now()}.jpg`,
          type: MediaType.PHOTO,
          size: node.image.fileSize || 0,
          width: node.image.width,
          height: node.image.height,
          creationDate: node.timestamp,
          location: node.location
            ? {
                latitude: node.location.latitude!,
                longitude: node.location.longitude!,
              }
            : undefined,
        };
      });
    } catch (error) {
      console.error('Error getting photos from camera roll:', error);
      return [];
    }
  }

  /**
   * Get videos from camera roll
   */
  private async getVideosFromCameraRoll(): Promise<MediaAsset[]> {
    try {
      const result = await CameraRoll.getPhotos({
        first: 1000,
        assetType: 'Videos',
        include: ['filename', 'fileSize', 'location'],
      });

      return result.edges.map((edge) => {
        const node = edge.node;
        return {
          id: node.id || uuidv4(),
          uri: node.image.uri,
          filename: node.image.filename || `video_${Date.now()}.mp4`,
          type: MediaType.VIDEO,
          size: node.image.fileSize || 0,
          width: node.image.width,
          height: node.image.height,
          creationDate: node.timestamp,
          location: node.location
            ? {
                latitude: node.location.latitude!,
                longitude: node.location.longitude!,
              }
            : undefined,
        };
      });
    } catch (error) {
      console.error('Error getting videos from camera roll:', error);
      return [];
    }
  }

  /**
   * Filter out media that's already been backed up
   */
  private async filterNewMedia(media: MediaAsset[]): Promise<MediaAsset[]> {
    const newMedia: MediaAsset[] = [];

    for (const item of media) {
      // Check if already exists in database
      const exists = await DatabaseService.recordExistsByUri(item.uri);

      if (!exists) {
        // Also check if it's newer than last sync (additional filter)
        if (item.creationDate >= this.lastSyncTimestamp) {
          newMedia.push(item);
        }
      }
    }

    return newMedia;
  }

  /**
   * Add media to backup queue
   */
  private async addToBackupQueue(media: MediaAsset): Promise<void> {
    try {
      // Get file size if not available
      let fileSize = media.size;
      if (!fileSize) {
        const cleanUri = media.uri.replace('file://', '');
        const fileInfo = await RNFS.stat(cleanUri);
        fileSize = fileInfo.size;
      }

      // Create backup record
      const record: BackupRecord = {
        id: uuidv4(),
        localUri: media.uri,
        filename: media.filename,
        mediaType: media.type,
        fileSize,
        captureDate: media.creationDate,
        uploadStatus: UploadStatus.PENDING,
        retryCount: 0,
        metadata: {
          width: media.width,
          height: media.height,
          location: media.location,
        },
      };

      // Insert into database
      await DatabaseService.insertRecord(record);

      console.log(`Added ${media.filename} to backup queue`);
    } catch (error) {
      console.error(`Error adding ${media.filename} to backup queue:`, error);
    }
  }

  /**
   * Get last sync timestamp
   */
  getLastSyncTimestamp(): number {
    return this.lastSyncTimestamp;
  }

  /**
   * Force rescan (ignores last sync timestamp)
   */
  async forceRescan(): Promise<number> {
    this.lastSyncTimestamp = 0;
    await AsyncStorage.setItem(APP_CONSTANTS.STORAGE_KEYS.LAST_SYNC, '0');
    return await this.scanForNewMedia();
  }
}

export default new PhotoMonitorService();

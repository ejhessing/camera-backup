import SQLite, {SQLiteDatabase} from 'react-native-sqlite-storage';
import {BackupRecord, UploadStatus, MediaType} from '../types';
import {APP_CONSTANTS} from '../config/app.config';

// Enable debugging
SQLite.DEBUG(false);
SQLite.enablePromise(true);

class DatabaseService {
  private db: SQLiteDatabase | null = null;

  /**
   * Initialize database and create tables
   */
  async init(): Promise<void> {
    try {
      this.db = await SQLite.openDatabase({
        name: APP_CONSTANTS.DB_NAME,
        location: 'default',
      });

      await this.createTables();
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Database initialization error:', error);
      throw error;
    }
  }

  /**
   * Create database tables
   */
  private async createTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS backup_records (
        id TEXT PRIMARY KEY,
        localUri TEXT NOT NULL,
        filename TEXT NOT NULL,
        mediaType TEXT NOT NULL,
        fileSize INTEGER NOT NULL,
        captureDate INTEGER NOT NULL,
        uploadDate INTEGER,
        uploadStatus TEXT NOT NULL,
        s3Key TEXT,
        s3Bucket TEXT,
        deletionEligibleDate INTEGER,
        retryCount INTEGER DEFAULT 0,
        lastError TEXT,
        metadataJson TEXT,
        createdAt INTEGER NOT NULL,
        updatedAt INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_uploadStatus ON backup_records(uploadStatus);
      CREATE INDEX IF NOT EXISTS idx_captureDate ON backup_records(captureDate);
      CREATE INDEX IF NOT EXISTS idx_deletionEligibleDate ON backup_records(deletionEligibleDate);
    `;

    await this.db.executeSql(createTableQuery);
  }

  /**
   * Insert a new backup record
   */
  async insertRecord(record: BackupRecord): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const now = Date.now();
    const query = `
      INSERT INTO backup_records (
        id, localUri, filename, mediaType, fileSize, captureDate,
        uploadDate, uploadStatus, s3Key, s3Bucket, deletionEligibleDate,
        retryCount, lastError, metadataJson, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      record.id,
      record.localUri,
      record.filename,
      record.mediaType,
      record.fileSize,
      record.captureDate,
      record.uploadDate || null,
      record.uploadStatus,
      record.s3Key || null,
      record.s3Bucket || null,
      record.deletionEligibleDate || null,
      record.retryCount,
      record.lastError || null,
      record.metadata ? JSON.stringify(record.metadata) : null,
      now,
      now,
    ];

    await this.db.executeSql(query, values);
  }

  /**
   * Update an existing backup record
   */
  async updateRecord(id: string, updates: Partial<BackupRecord>): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const fields: string[] = [];
    const values: any[] = [];

    Object.entries(updates).forEach(([key, value]) => {
      if (key === 'metadata') {
        fields.push('metadataJson = ?');
        values.push(JSON.stringify(value));
      } else if (key !== 'id') {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    });

    fields.push('updatedAt = ?');
    values.push(Date.now());
    values.push(id);

    const query = `UPDATE backup_records SET ${fields.join(', ')} WHERE id = ?`;
    await this.db.executeSql(query, values);
  }

  /**
   * Get a single backup record by ID
   */
  async getRecord(id: string): Promise<BackupRecord | null> {
    if (!this.db) throw new Error('Database not initialized');

    const query = 'SELECT * FROM backup_records WHERE id = ?';
    const [results] = await this.db.executeSql(query, [id]);

    if (results.rows.length === 0) return null;

    return this.mapRowToRecord(results.rows.item(0));
  }

  /**
   * Get records by status
   */
  async getRecordsByStatus(status: UploadStatus): Promise<BackupRecord[]> {
    if (!this.db) throw new Error('Database not initialized');

    const query = 'SELECT * FROM backup_records WHERE uploadStatus = ? ORDER BY captureDate DESC';
    const [results] = await this.db.executeSql(query, [status]);

    const records: BackupRecord[] = [];
    for (let i = 0; i < results.rows.length; i++) {
      records.push(this.mapRowToRecord(results.rows.item(i)));
    }

    return records;
  }

  /**
   * Get records eligible for deletion
   */
  async getRecordsEligibleForDeletion(): Promise<BackupRecord[]> {
    if (!this.db) throw new Error('Database not initialized');

    const now = Date.now();
    const query = `
      SELECT * FROM backup_records
      WHERE uploadStatus = ? AND deletionEligibleDate <= ?
      ORDER BY deletionEligibleDate ASC
    `;

    const [results] = await this.db.executeSql(query, [UploadStatus.COMPLETED, now]);

    const records: BackupRecord[] = [];
    for (let i = 0; i < results.rows.length; i++) {
      records.push(this.mapRowToRecord(results.rows.item(i)));
    }

    return records;
  }

  /**
   * Get pending uploads (pending or failed with retry count < max)
   */
  async getPendingUploads(limit?: number): Promise<BackupRecord[]> {
    if (!this.db) throw new Error('Database not initialized');

    const maxRetries = APP_CONSTANTS.UPLOAD.MAX_RETRIES;
    const query = `
      SELECT * FROM backup_records
      WHERE (uploadStatus = ? OR (uploadStatus = ? AND retryCount < ?))
      ORDER BY captureDate ASC
      ${limit ? `LIMIT ${limit}` : ''}
    `;

    const [results] = await this.db.executeSql(query, [
      UploadStatus.PENDING,
      UploadStatus.FAILED,
      maxRetries,
    ]);

    const records: BackupRecord[] = [];
    for (let i = 0; i < results.rows.length; i++) {
      records.push(this.mapRowToRecord(results.rows.item(i)));
    }

    return records;
  }

  /**
   * Check if a record exists by local URI
   */
  async recordExistsByUri(localUri: string): Promise<boolean> {
    if (!this.db) throw new Error('Database not initialized');

    const query = 'SELECT COUNT(*) as count FROM backup_records WHERE localUri = ?';
    const [results] = await this.db.executeSql(query, [localUri]);

    return results.rows.item(0).count > 0;
  }

  /**
   * Delete a record
   */
  async deleteRecord(id: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const query = 'DELETE FROM backup_records WHERE id = ?';
    await this.db.executeSql(query, [id]);
  }

  /**
   * Get statistics
   */
  async getStats(): Promise<{
    totalBackedUp: number;
    totalPhotos: number;
    totalVideos: number;
    pendingUploads: number;
    failedUploads: number;
    storageSaved: number;
  }> {
    if (!this.db) throw new Error('Database not initialized');

    const queries = [
      `SELECT COUNT(*) as count, COALESCE(SUM(fileSize), 0) as totalSize
       FROM backup_records WHERE uploadStatus = ?`,
      `SELECT COUNT(*) as count FROM backup_records
       WHERE uploadStatus = ? AND mediaType = ?`,
      `SELECT COUNT(*) as count FROM backup_records
       WHERE uploadStatus = ? AND mediaType = ?`,
      `SELECT COUNT(*) as count FROM backup_records WHERE uploadStatus = ?`,
      `SELECT COUNT(*) as count FROM backup_records WHERE uploadStatus = ?`,
    ];

    const [completed] = await this.db.executeSql(queries[0], [UploadStatus.COMPLETED]);
    const [photos] = await this.db.executeSql(queries[1], [
      UploadStatus.COMPLETED,
      MediaType.PHOTO,
    ]);
    const [videos] = await this.db.executeSql(queries[2], [
      UploadStatus.COMPLETED,
      MediaType.VIDEO,
    ]);
    const [pending] = await this.db.executeSql(queries[3], [UploadStatus.PENDING]);
    const [failed] = await this.db.executeSql(queries[4], [UploadStatus.FAILED]);

    return {
      totalBackedUp: completed.rows.item(0).count,
      totalPhotos: photos.rows.item(0).count,
      totalVideos: videos.rows.item(0).count,
      pendingUploads: pending.rows.item(0).count,
      failedUploads: failed.rows.item(0).count,
      storageSaved: completed.rows.item(0).totalSize,
    };
  }

  /**
   * Clear all records (for testing/reset)
   */
  async clearAllRecords(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.executeSql('DELETE FROM backup_records');
  }

  /**
   * Map database row to BackupRecord
   */
  private mapRowToRecord(row: any): BackupRecord {
    return {
      id: row.id,
      localUri: row.localUri,
      filename: row.filename,
      mediaType: row.mediaType as MediaType,
      fileSize: row.fileSize,
      captureDate: row.captureDate,
      uploadDate: row.uploadDate,
      uploadStatus: row.uploadStatus as UploadStatus,
      s3Key: row.s3Key,
      s3Bucket: row.s3Bucket,
      deletionEligibleDate: row.deletionEligibleDate,
      retryCount: row.retryCount,
      lastError: row.lastError,
      metadata: row.metadataJson ? JSON.parse(row.metadataJson) : undefined,
    };
  }

  /**
   * Close database connection
   */
  async close(): Promise<void> {
    if (this.db) {
      await this.db.close();
      this.db = null;
    }
  }
}

export default new DatabaseService();

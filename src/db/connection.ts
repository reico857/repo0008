import Database from 'better-sqlite3';
import { config } from '../config';
import { ensureDir } from '../utils/fs';
import { join, dirname } from 'path';

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!dbInstance) {
    if (config.dbPath !== ':memory:') {
      const dbDir = dirname(config.dbPath);
      ensureDir(dbDir);
    }
    dbInstance = new Database(config.dbPath);
    dbInstance.pragma('journal_mode = WAL');
    dbInstance.pragma('foreign_keys = ON');
  }
  return dbInstance;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export function resetDb(): Database.Database {
  closeDb();
  if (config.dbPath !== ':memory:') {
    const fs = require('fs');
    if (fs.existsSync(config.dbPath)) {
      fs.unlinkSync(config.dbPath);
    }
  }
  return getDb();
}

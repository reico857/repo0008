import Database from 'better-sqlite3';
import { getConfig } from '../config';
import { ensureDir } from '../utils/fs';
import { dirname } from 'path';

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!dbInstance) {
    const config = getConfig();
    const dbDir = dirname(config.dbPath);
    ensureDir(dbDir);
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
  const config = getConfig();
  closeDb();
  const fs = require('fs');
  if (fs.existsSync(config.dbPath)) {
    fs.unlinkSync(config.dbPath);
  }
  return getDb();
}

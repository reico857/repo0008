import Database from 'better-sqlite3';
import { getConfig } from '../config';
import { ensureDir } from '../utils/fs';
import { join, dirname } from 'path';

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!dbInstance) {
    const dbPath = getConfig().dbPath;
    const dbDir = dirname(dbPath);
    ensureDir(dbDir);
    dbInstance = new Database(dbPath);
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
  const fs = require('fs');
  const dbPath = getConfig().dbPath;
  if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
  }
  return getDb();
}

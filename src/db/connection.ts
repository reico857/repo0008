import Database from 'better-sqlite3';
import { existsSync, unlinkSync } from 'fs';
import { dirname } from 'path';
import { getConfig } from '../config';
import { ensureDir } from '../utils/fs';

let dbInstance: Database.Database | null = null;
let activeDbPath: string | null = null;

function configureDatabase(db: Database.Database) {
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
}

function cleanupSidecarFiles(dbPath: string) {
  const sidecarFiles = [`${dbPath}-wal`, `${dbPath}-shm`, `${dbPath}-journal`];

  for (const filePath of sidecarFiles) {
    if (existsSync(filePath)) {
      unlinkSync(filePath);
    }
  }
}

export function getDb(dbPath = getConfig().dbPath): Database.Database {
  if (!dbInstance || activeDbPath !== dbPath) {
    closeDb();
    ensureDir(dirname(dbPath));
    dbInstance = new Database(dbPath);
    activeDbPath = dbPath;
    configureDatabase(dbInstance);
  }

  return dbInstance;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }

  activeDbPath = null;
}

export function deleteDbFile(dbPath = getConfig().dbPath): void {
  closeDb();
  if (existsSync(dbPath)) {
    unlinkSync(dbPath);
  }
  cleanupSidecarFiles(dbPath);
}

export function resetDb(dbPath = getConfig().dbPath): Database.Database {
  deleteDbFile(dbPath);
  return getDb(dbPath);
}

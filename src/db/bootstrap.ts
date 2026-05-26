import Database from 'better-sqlite3';
import { seedDatabase } from '../seed';
import { getDb, resetDb } from './connection';
import { runMigrations } from './migrations';

interface InitializeDatabaseOptions {
  dbPath?: string;
  reset?: boolean;
  seed?: boolean;
}

export function initializeDatabase(options: InitializeDatabaseOptions = {}): Database.Database {
  const { dbPath, reset = false, seed = false } = options;
  const db = reset ? resetDb(dbPath) : getDb(dbPath);

  runMigrations(db);

  if (seed) {
    seedDatabase(db);
  }

  return db;
}

import { mkdirSync } from 'fs';
import { join } from 'path';
import { initializeDatabase } from '../../src/db/bootstrap';
import { closeDb, deleteDbFile } from '../../src/db/connection';

interface TestDatabaseOptions {
  seed?: boolean;
}

export function getTestDbPath(name: string): string {
  const testDbDir = process.env.TEST_DB_DIR || join(process.cwd(), 'data', 'test');
  mkdirSync(testDbDir, { recursive: true });
  return join(testDbDir, `${name}.sqlite`);
}

export function setupTestDatabase(name: string, options: TestDatabaseOptions = {}): string {
  const dbPath = getTestDbPath(name);
  process.env.DB_PATH = dbPath;
  initializeDatabase({ dbPath, reset: true, seed: options.seed ?? false });
  return dbPath;
}

export function teardownTestDatabase(dbPath: string): void {
  delete process.env.DB_PATH;
  closeDb();
  deleteDbFile(dbPath);
}

import { join } from 'path';

const testDbPath = join(process.cwd(), 'data', 'test.sqlite');
const testDbJournalPath = `${testDbPath}-journal`;
const testDbWalPath = `${testDbPath}-wal`;
const testDbShmPath = `${testDbPath}-shm`;

export function setupTestEnvironment() {
  process.env.NODE_ENV = 'test';
  process.env.DB_PATH = testDbPath;
  process.env.LOG_LEVEL = 'error';
}

export function getTestDbPaths() {
  return {
    dbPath: testDbPath,
    journalPath: testDbJournalPath,
    walPath: testDbWalPath,
    shmPath: testDbShmPath,
  };
}

import { mkdirSync, mkdtempSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';

if (!process.env.TEST_DB_DIR) {
  const rootDir = join(tmpdir(), 'report-lineage-impact-api-tests');
  mkdirSync(rootDir, { recursive: true });
  process.env.TEST_DB_DIR = mkdtempSync(join(rootDir, 'run-'));
}

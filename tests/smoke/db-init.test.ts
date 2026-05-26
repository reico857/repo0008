import Database from 'better-sqlite3';
import { existsSync } from 'fs';
import { join } from 'path';
import { execFileSync } from 'child_process';
import { afterEach, describe, expect, it } from 'vitest';
import { getTestDbPath, teardownTestDatabase } from '../support/test-db';

const createdDbPaths: string[] = [];

function getTsxBinaryPath(): string {
  return join(process.cwd(), 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx');
}

describe('Database init smoke tests', () => {
  afterEach(() => {
    for (const dbPath of createdDbPaths.splice(0)) {
      teardownTestDatabase(dbPath);
    }
  });

  it('db:init creates and seeds an isolated database', () => {
    const dbPath = getTestDbPath('smoke-init');
    createdDbPaths.push(dbPath);

    execFileSync(getTsxBinaryPath(), ['scripts/init-db.ts'], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        NODE_ENV: 'test',
        LOG_LEVEL: 'silent',
        DB_PATH: dbPath,
      },
      stdio: 'pipe',
    });

    expect(existsSync(dbPath)).toBe(true);

    const db = new Database(dbPath, { readonly: true });
    const metricCount = db.prepare('SELECT COUNT(*) as count FROM metric_definition').get() as { count: number };
    const reportCount = db.prepare('SELECT COUNT(*) as count FROM dashboard_report').get() as { count: number };
    const tableCount = db
      .prepare(
        "SELECT COUNT(*) as count FROM sqlite_master WHERE type = 'table' AND name IN ('metric_definition', 'metric_version', 'dataset_field', 'dashboard_report', 'lineage_edge', 'change_request', 'owner_confirmation', 'impact_result')"
      )
      .get() as { count: number };

    db.close();

    expect(tableCount.count).toBe(8);
    expect(metricCount.count).toBeGreaterThanOrEqual(15);
    expect(reportCount.count).toBeGreaterThanOrEqual(10);
  });
});

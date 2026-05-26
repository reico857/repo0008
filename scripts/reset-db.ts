import { getConfig } from '../src/config';
import { initializeDatabase } from '../src/db/bootstrap';
import { closeDb } from '../src/db/connection';
import { logInfo } from '../src/utils/logger';

function main() {
  const { dbPath } = getConfig();
  initializeDatabase({ reset: true, seed: true });
  logInfo('Database reset and seeded', { dbPath });
  closeDb();
}

main();

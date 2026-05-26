import { getDb, closeDb } from '../src/db/connection';
import { runMigrations } from '../src/db/migrations';
import { seedDatabase } from '../src/seed';
import { logInfo } from '../src/utils/logger';

function main() {
  const db = getDb();
  runMigrations(db);
  seedDatabase(db);
  logInfo('Database initialized and seeded');
  closeDb();
}

main();

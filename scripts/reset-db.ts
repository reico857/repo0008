import { resetDb, closeDb } from '../src/db/connection';
import { runMigrations } from '../src/db/migrations';
import { seedDatabase } from '../src/seed';
import { logInfo } from '../src/utils/logger';

function main() {
  const db = resetDb();
  runMigrations(db);
  seedDatabase(db);
  logInfo('Database reset and seeded');
  closeDb();
}

main();

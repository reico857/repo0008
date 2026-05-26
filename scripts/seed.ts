import { getDb, closeDb } from '../src/db/connection';
import { seedDatabase } from '../src/seed';
import { logInfo } from '../src/utils/logger';

function main() {
  const db = getDb();
  seedDatabase(db);
  logInfo('Database seeded');
  closeDb();
}

main();

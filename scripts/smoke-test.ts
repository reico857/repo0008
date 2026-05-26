import { join } from 'path';
import { resetDb, closeDb } from '../src/db/connection';
import { runMigrations } from '../src/db/migrations';
import { seedDatabase } from '../src/seed';
import { getTestDbPaths, setupTestEnvironment } from '../tests/setup';

function main() {
  console.log('🧪 Starting database smoke test...');
  setupTestEnvironment();
  
  try {
    console.log('  1. Resetting test database...');
    const db = resetDb();
    
    console.log('  2. Running migrations...');
    runMigrations(db);
    
    console.log('  3. Seeding test data...');
    seedDatabase(db);
    
    console.log('  4. Verifying database structure...');
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      )
      .all() as { name: string }[];
    
    const expectedTables = [
      'metric_definition',
      'metric_version',
      'dataset_field',
      'dashboard_report',
      'lineage_edge',
      'change_request',
      'owner_confirmation',
      'impact_result',
    ];
    
    const tableNames = tables.map(t => t.name);
    const missingTables = expectedTables.filter(t => !tableNames.includes(t));
    
    if (missingTables.length > 0) {
      console.error(`❌ Missing tables: ${missingTables.join(', ')}`);
      process.exit(1);
    }
    
    console.log(`  ✓ Found ${tables.length} tables`);
    
    console.log('  5. Verifying seed data...');
    const metricCount = (db.prepare('SELECT COUNT(*) as count FROM metric_definition').get() as { count: number }).count;
    const datasetCount = (db.prepare('SELECT COUNT(*) as count FROM dataset_field').get() as { count: number }).count;
    const reportCount = (db.prepare('SELECT COUNT(*) as count FROM dashboard_report').get() as { count: number }).count;
    const lineageCount = (db.prepare('SELECT COUNT(*) as count FROM lineage_edge').get() as { count: number }).count;
    
    console.log(`    - Metrics: ${metricCount}`);
    console.log(`    - Dataset fields: ${datasetCount}`);
    console.log(`    - Reports: ${reportCount}`);
    console.log(`    - Lineage edges: ${lineageCount}`);
    
    if (metricCount === 0 || reportCount === 0) {
      console.error('❌ Seed data is missing or incomplete');
      process.exit(1);
    }
    
    console.log('  ✓ Seed data verified');
    
    closeDb();
    
    console.log('\n✅ Smoke test passed! Database initialization works correctly.\n');
    
  } catch (error) {
    console.error('\n❌ Smoke test failed:', error);
    process.exit(1);
  }
}

main();

import { getDb, resetDb } from './src/db/connection';
import { runMigrations } from './src/db/migrations';
import { seedDatabase } from './src/seed';
import { ChangeRepository } from './src/repositories/change.repository';
import { ConfirmationRepository } from './src/repositories/confirmation.repository';

const db = resetDb();
runMigrations(db);
seedDatabase(db);

const changeRepo = new ChangeRepository();
const confirmationRepo = new ConfirmationRepository();

const changes = changeRepo.findAll();
console.log('Changes count:', changes.length);
console.log('Sample change:', changes[0]);

const confirmations = confirmationRepo.findAll();
console.log('Confirmations count:', confirmations.length);
console.log('Sample confirmation:', confirmations[0]);

const created = confirmationRepo.create({
  changeRequestId: changes[0].id,
  ownerType: 'metric',
  ownerId: 1,
  ownerName: 'test_owner',
  confirmed: false,
  comment: 'init'
});

console.log('Created confirmation:', created);

const updated = confirmationRepo.update(created.id, { confirmed: true });
console.log('Updated confirmation:', updated);

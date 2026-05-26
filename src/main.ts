import Fastify from 'fastify';
import { config } from './config';
import { getDb, closeDb } from './db/connection';
import { runMigrations } from './db/migrations';
import { registerRoutes } from './routes';
import { logInfo, logError } from './utils/logger';

const app = Fastify({
  logger: config.env === 'development',
});

async function bootstrap() {
  try {
    const db = getDb();
    runMigrations(db);
    logInfo('Database initialized');

    await registerRoutes(app);

    app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

    await app.listen({ port: config.port, host: config.host });
    logInfo('Server started', { port: config.port, host: config.host });
  } catch (err) {
    logError('Failed to start server', err);
    process.exit(1);
  }
}

process.on('SIGINT', async () => {
  await app.close();
  closeDb();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await app.close();
  closeDb();
  process.exit(0);
});

bootstrap();

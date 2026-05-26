import { buildApp } from './app';
import { getConfig } from './config';
import { initializeDatabase } from './db/bootstrap';
import { closeDb } from './db/connection';
import { logError, logInfo } from './utils/logger';

let app: Awaited<ReturnType<typeof buildApp>> | null = null;

async function bootstrap() {
  try {
    const config = getConfig();
    initializeDatabase();
    logInfo('Database initialized', { dbPath: config.dbPath });

    app = await buildApp();
    await app.listen({ port: config.port, host: config.host });

    logInfo('Server started', { port: config.port, host: config.host });
  } catch (err) {
    logError('Failed to start server', err);
    closeDb();
    process.exit(1);
  }
}

async function shutdown() {
  if (app) {
    await app.close();
  }
  closeDb();
  process.exit(0);
}

process.on('SIGINT', () => {
  void shutdown();
});

process.on('SIGTERM', () => {
  void shutdown();
});

void bootstrap();

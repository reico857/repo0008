import Fastify, { FastifyInstance } from 'fastify';
import { getConfig } from './config';
import { registerRoutes } from './routes';

export async function buildApp(): Promise<FastifyInstance> {
  const { env } = getConfig();
  const app = Fastify({
    logger: env === 'development',
  });

  await registerRoutes(app);

  app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

  return app;
}

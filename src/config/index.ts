import { isAbsolute, resolve } from 'path';

export type AppEnv = 'development' | 'test' | 'production';

function readEnv(): AppEnv {
  const env = process.env.NODE_ENV;
  if (env === 'test' || env === 'production') {
    return env;
  }
  return 'development';
}

function readPort(): number {
  const rawPort = process.env.PORT;
  const port = Number(rawPort ?? 3000);
  return Number.isFinite(port) ? port : 3000;
}

function readDbPath(env: AppEnv): string {
  const rawPath = process.env.DB_PATH || (env === 'test' ? './data/test/lineage.test.sqlite' : './data/lineage.sqlite');
  return isAbsolute(rawPath) ? rawPath : resolve(process.cwd(), rawPath);
}

export function getConfig() {
  const env = readEnv();

  return {
    port: readPort(),
    host: process.env.HOST || '0.0.0.0',
    dbPath: readDbPath(env),
    env,
    logLevel: process.env.LOG_LEVEL || 'info',
  } as const;
}

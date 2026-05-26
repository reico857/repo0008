function getEnv(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}

export const config = {
  get port(): number {
    return Number(getEnv('PORT', '3000'));
  },
  get host(): string {
    return getEnv('HOST', '0.0.0.0');
  },
  get dbPath(): string {
    return getEnv('DB_PATH', './data/lineage.sqlite');
  },
  get env(): string {
    return getEnv('NODE_ENV', 'development');
  },
  get logLevel(): string {
    return getEnv('LOG_LEVEL', 'info');
  },
};

export const config = {
  get port() {
    return Number(process.env.PORT || 3000);
  },
  get host() {
    return process.env.HOST || '0.0.0.0';
  },
  get dbPath() {
    return process.env.DB_PATH || './data/lineage.sqlite';
  },
  get env() {
    return process.env.NODE_ENV || 'development';
  },
  get logLevel() {
    return process.env.LOG_LEVEL || 'info';
  },
};

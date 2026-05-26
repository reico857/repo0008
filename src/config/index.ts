export function getConfig() {
  return {
    port: Number(process.env.PORT || 3000),
    host: process.env.HOST || '0.0.0.0',
    dbPath: process.env.DB_PATH || './data/lineage.sqlite',
    env: process.env.NODE_ENV || 'development',
    logLevel: process.env.LOG_LEVEL || 'info',
  } as const;
}

// 保持向后兼容的导出
export const config = getConfig();

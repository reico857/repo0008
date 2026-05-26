import { getConfig } from '../config';

export function logInfo(message: string, meta?: Record<string, unknown>) {
  if (getConfig().env !== 'test') {
    console.log(JSON.stringify({ level: 'info', message, ...meta, time: new Date().toISOString() }));
  }
}

export function logError(message: string, error?: unknown) {
  if (getConfig().env !== 'test') {
    console.error(JSON.stringify({ level: 'error', message, error: String(error), time: new Date().toISOString() }));
  }
}

export function logWarn(message: string, meta?: Record<string, unknown>) {
  if (getConfig().env !== 'test') {
    console.warn(JSON.stringify({ level: 'warn', message, ...meta, time: new Date().toISOString() }));
  }
}

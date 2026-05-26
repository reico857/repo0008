import { Statement } from 'better-sqlite3';
import { getDb } from './connection';

export function prepare(stmt: string) {
  return getDb().prepare(stmt);
}

export function runAll<TRow>(stmt: Statement, ...params: unknown[]): TRow[] {
  return stmt.all(...params) as TRow[];
}

export function runGet<TRow>(stmt: Statement, ...params: unknown[]): TRow | undefined {
  return stmt.get(...params) as TRow | undefined;
}

export function runRun(stmt: Statement, ...params: unknown[]): { changes: number; lastInsertRowid: number | bigint } {
  return stmt.run(...params);
}

export function buildColumnSetters(
  columnMap: Record<string, string>,
  data: Record<string, unknown>
): { sql: string; values: unknown[] } {
  const sets: string[] = [];
  const values: unknown[] = [];

  for (const [domainKey, dbColumn] of Object.entries(columnMap)) {
    const value = data[domainKey];
    if (value !== undefined) {
      sets.push(`${dbColumn} = ?`);
      values.push(value);
    }
  }

  return { sql: sets.join(', '), values };
}
import Database from 'better-sqlite3';
import { getDb } from '../db/connection';
import { mapToCamelCase, toSnakeCase } from '../utils/mapper';

export abstract class BaseRepository<T extends { id: number }> {
  protected db: Database;
  protected abstract tableName: string;

  constructor() {
    this.db = getDb();
  }

  findAll(): T[] {
    const rows = this.db.prepare(`SELECT * FROM ${this.tableName} ORDER BY id DESC`).all();
    return mapToCamelCase<T[]>(rows);
  }

  findById(id: number): T | undefined {
    const row = this.db.prepare(`SELECT * FROM ${this.tableName} WHERE id = ?`).get(id);
    return row ? mapToCamelCase<T>(row) : undefined;
  }

  delete(id: number): boolean {
    const result = this.db.prepare(`DELETE FROM ${this.tableName} WHERE id = ?`).run(id);
    return result.changes > 0;
  }

  protected buildUpdateQuery(id: number, data: Partial<Omit<T, 'id' | 'createdAt' | 'updatedAt'>>): T | undefined {
    const sets: string[] = [];
    const values: unknown[] = [];

    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        sets.push(`${toSnakeCase(key)} = ?`);
        // Handle boolean mapping for sqlite
        values.push(typeof value === 'boolean' ? (value ? 1 : 0) : value);
      }
    }

    if (sets.length === 0) return this.findById(id);

    // If table has updated_at, we update it. (assuming we do if we call update)
    // To be safe, we can just check if updated_at exists in columns, but since it's hardcoded, we'll let subclasses handle specific updated_at logic or append it here.
    const hasUpdatedAt = this.hasUpdatedAtColumn();
    if (hasUpdatedAt) {
      sets.push("updated_at = datetime('now')");
    }

    values.push(id);
    this.db.prepare(`UPDATE ${this.tableName} SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    
    return this.findById(id);
  }

  protected hasUpdatedAtColumn(): boolean {
    return true; // Overriden in subclasses if false
  }
}

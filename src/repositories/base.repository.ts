import { getDb } from '../db/connection';
import { Database } from 'better-sqlite3';
import { createFieldMapper, FieldMapping } from '../utils/mapper';

export abstract class BaseRepository<
  T extends { id?: number },
  R extends { id: number }
> {
  protected db: Database;
  protected readonly tableName: string;
  protected readonly fieldMapping: FieldMapping;
  protected readonly booleanFields: string[];
  protected readonly mapper;
  protected readonly idField = 'id';
  protected readonly autoSetUpdatedAt: boolean;

  constructor(
    tableName: string,
    fieldMapping: FieldMapping,
    options: {
      booleanFields?: string[];
      autoSetUpdatedAt?: boolean;
    } = {}
  ) {
    this.db = getDb();
    this.tableName = tableName;
    this.fieldMapping = fieldMapping;
    this.booleanFields = options.booleanFields || [];
    this.autoSetUpdatedAt = options.autoSetUpdatedAt ?? true;
    this.mapper = createFieldMapper<T, R>(fieldMapping, this.booleanFields);
  }

  protected getColumnNames(): string[] {
    return Object.values(this.fieldMapping);
  }

  protected getColumnName(camelKey: string): string | undefined {
    return this.fieldMapping[camelKey];
  }

  findAll(options?: { orderBy?: string; order?: 'ASC' | 'DESC' }): T[] {
    const orderBy = options?.orderBy ? this.getColumnName(options.orderBy) || 'id' : 'id';
    const order = options?.order || 'DESC';
    const sql = `SELECT * FROM ${this.tableName} ORDER BY ${orderBy} ${order}`;
    const records = this.db.prepare(sql).all() as R[];
    return this.mapper.fromRecords(records);
  }

  findById(id: number): T | undefined {
    const idColumn = this.getColumnName(this.idField) || 'id';
    const record = this.db.prepare(`SELECT * FROM ${this.tableName} WHERE ${idColumn} = ?`).get(id) as R | undefined;
    return record ? this.mapper.fromRecord(record) : undefined;
  }

  findBy(field: string, value: unknown, options?: { orderBy?: string; order?: 'ASC' | 'DESC' }): T[] {
    const column = this.getColumnName(field);
    if (!column) return [];
    const orderBy = options?.orderBy ? this.getColumnName(options.orderBy) || 'id' : 'id';
    const order = options?.order || 'DESC';
    const sql = `SELECT * FROM ${this.tableName} WHERE ${column} = ? ORDER BY ${orderBy} ${order}`;
    const records = this.db.prepare(sql).all(value) as R[];
    return this.mapper.fromRecords(records);
  }

  findByMultiple(fields: Record<string, unknown>, options?: { orderBy?: string; order?: 'ASC' | 'DESC' }): T[] {
    const conditions: string[] = [];
    const values: unknown[] = [];
    for (const [key, value] of Object.entries(fields)) {
      const column = this.getColumnName(key);
      if (column) {
        conditions.push(`${column} = ?`);
        values.push(value);
      }
    }
    if (conditions.length === 0) return this.findAll(options);

    const orderBy = options?.orderBy ? this.getColumnName(options.orderBy) || 'id' : 'id';
    const order = options?.order || 'DESC';
    const sql = `SELECT * FROM ${this.tableName} WHERE ${conditions.join(' AND ')} ORDER BY ${orderBy} ${order}`;
    const records = this.db.prepare(sql).all(...values) as R[];
    return this.mapper.fromRecords(records);
  }

  create(data: Partial<T>): T {
    const record = this.mapper.toRecord(data, false);
    const columns = Object.keys(record);
    const placeholders = columns.map(() => '?').join(', ');
    const values = Object.values(record);
    const sql = `INSERT INTO ${this.tableName} (${columns.join(', ')}) VALUES (${placeholders})`;
    const result = this.db.prepare(sql).run(...values);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<T>): T | undefined {
    const record = this.mapper.toRecord(data, false);
    const sets: string[] = [];
    const values: unknown[] = [];

    for (const [key, value] of Object.entries(record)) {
      if (value !== undefined) {
        sets.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (sets.length === 0) return this.findById(id);

    if (this.autoSetUpdatedAt) {
      const updatedAtColumn = this.getColumnName('updatedAt');
      if (updatedAtColumn && !sets.some(s => s.startsWith(updatedAtColumn))) {
        sets.push(`${updatedAtColumn} = datetime('now')`);
      }
    }

    const idColumn = this.getColumnName(this.idField) || 'id';
    values.push(id);
    const sql = `UPDATE ${this.tableName} SET ${sets.join(', ')} WHERE ${idColumn} = ?`;
    this.db.prepare(sql).run(...values);
    return this.findById(id);
  }

  delete(id: number): boolean {
    const idColumn = this.getColumnName(this.idField) || 'id';
    const result = this.db.prepare(`DELETE FROM ${this.tableName} WHERE ${idColumn} = ?`).run(id);
    return result.changes > 0;
  }

  deleteBy(field: string, value: unknown): boolean {
    const column = this.getColumnName(field);
    if (!column) return false;
    const result = this.db.prepare(`DELETE FROM ${this.tableName} WHERE ${column} = ?`).run(value);
    return result.changes > 0;
  }
}

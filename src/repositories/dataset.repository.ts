import { getDb } from '../db/connection';
import { DatasetField } from '../types';
import { DatasetFieldRecord } from '../types/record';
import { Mappers } from './base.repository';

export class DatasetRepository {
  private db = getDb();
  private tableName = 'dataset_field';

  private mapToDomain(record: DatasetFieldRecord): DatasetField {
    return Mappers.DatasetField.toDomain(record);
  }

  findAll(): DatasetField[] {
    const rows = this.db.prepare(`SELECT * FROM ${this.tableName} ORDER BY id DESC`).all() as DatasetFieldRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  findById(id: number): DatasetField | undefined {
    const row = this.db.prepare(`SELECT * FROM ${this.tableName} WHERE id = ?`).get(id) as DatasetFieldRecord | undefined;
    return row ? this.mapToDomain(row) : undefined;
  }

  findByDatasetName(datasetName: string): DatasetField[] {
    const rows = this.db.prepare(`SELECT * FROM ${this.tableName} WHERE dataset_name = ?`).all(datasetName) as DatasetFieldRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  findByOwner(owner: string): DatasetField[] {
    const rows = this.db.prepare(`SELECT * FROM ${this.tableName} WHERE owner = ?`).all(owner) as DatasetFieldRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  create(data: Omit<DatasetField, 'id' | 'createdAt' | 'updatedAt'>): DatasetField {
    const stmt = this.db.prepare(
      `INSERT INTO ${this.tableName} (dataset_name, field_name, field_type, description, owner, is_primary_key) VALUES (?, ?, ?, ?, ?, ?)`
    );
    const result = stmt.run(data.datasetName, data.fieldName, data.fieldType, data.description, data.owner, data.isPrimaryKey ? 1 : 0);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Omit<DatasetField, 'id' | 'createdAt' | 'updatedAt'>>): DatasetField | undefined {
    const sets: string[] = [];
    const values: unknown[] = [];

    if (data.datasetName !== undefined) { sets.push('dataset_name = ?'); values.push(data.datasetName); }
    if (data.fieldName !== undefined) { sets.push('field_name = ?'); values.push(data.fieldName); }
    if (data.fieldType !== undefined) { sets.push('field_type = ?'); values.push(data.fieldType); }
    if (data.description !== undefined) { sets.push('description = ?'); values.push(data.description); }
    if (data.owner !== undefined) { sets.push('owner = ?'); values.push(data.owner); }
    if (data.isPrimaryKey !== undefined) { sets.push('is_primary_key = ?'); values.push(data.isPrimaryKey ? 1 : 0); }

    if (sets.length === 0) return this.findById(id);

    sets.push("updated_at = datetime('now')");
    values.push(id);

    this.db.prepare(`UPDATE ${this.tableName} SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare(`DELETE FROM ${this.tableName} WHERE id = ?`).run(id);
    return result.changes > 0;
  }
}
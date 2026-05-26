import { getDb } from '../db/connection';
import { DatasetField } from '../types';
import { toCamelCase, toCamelCaseList } from '../utils/convert';

export class DatasetRepository {
  private db = getDb();

  findAll(): DatasetField[] {
    const rows = this.db.prepare('SELECT * FROM dataset_field ORDER BY id DESC').all() as Record<string, unknown>[];
    return toCamelCaseList<DatasetField>(rows, ['isPrimaryKey']);
  }

  findById(id: number): DatasetField | undefined {
    const row = this.db.prepare('SELECT * FROM dataset_field WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return toCamelCase<DatasetField>(row, ['isPrimaryKey']);
  }

  findByDatasetName(datasetName: string): DatasetField[] {
    const rows = this.db.prepare('SELECT * FROM dataset_field WHERE dataset_name = ?').all(datasetName) as Record<string, unknown>[];
    return toCamelCaseList<DatasetField>(rows, ['isPrimaryKey']);
  }

  findByOwner(owner: string): DatasetField[] {
    const rows = this.db.prepare('SELECT * FROM dataset_field WHERE owner = ?').all(owner) as Record<string, unknown>[];
    return toCamelCaseList<DatasetField>(rows, ['isPrimaryKey']);
  }

  create(data: Omit<DatasetField, 'id' | 'createdAt' | 'updatedAt'>): DatasetField {
    const stmt = this.db.prepare(
      'INSERT INTO dataset_field (dataset_name, field_name, field_type, description, owner, is_primary_key) VALUES (?, ?, ?, ?, ?, ?)'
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
    this.db.prepare(`UPDATE dataset_field SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM dataset_field WHERE id = ?').run(id);
    return result.changes > 0;
  }
}

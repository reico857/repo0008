import { getDb } from '../db/connection';
import { DatasetField } from '../types';
import { convertSnakeToCamelObject } from '../utils/convert';

export class DatasetRepository {
  private db = getDb();

  findAll(): DatasetField[] {
    return this.db.prepare('SELECT * FROM dataset_field ORDER BY id DESC').all().map(convertSnakeToCamelObject) as DatasetField[];
  }

  findById(id: number): DatasetField | undefined {
    const result = this.db.prepare('SELECT * FROM dataset_field WHERE id = ?').get(id);
    return result ? (convertSnakeToCamelObject(result) as DatasetField) : undefined;
  }

  findByDatasetName(datasetName: string): DatasetField[] {
    return this.db.prepare('SELECT * FROM dataset_field WHERE dataset_name = ?').all(datasetName).map(convertSnakeToCamelObject) as DatasetField[];
  }

  findByOwner(owner: string): DatasetField[] {
    return this.db.prepare('SELECT * FROM dataset_field WHERE owner = ?').all(owner).map(convertSnakeToCamelObject) as DatasetField[];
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

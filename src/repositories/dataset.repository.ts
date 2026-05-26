import { getDb } from '../db/connection';
import { DatasetField } from '../types';

type DatasetFieldRow = {
  id: number;
  datasetName: string;
  fieldName: string;
  fieldType: string;
  description: string;
  owner: string;
  isPrimaryKey: number | boolean;
  createdAt: string;
  updatedAt: string;
};

const DATASET_SELECT = `
  SELECT
    id,
    dataset_name AS datasetName,
    field_name AS fieldName,
    field_type AS fieldType,
    description,
    owner,
    is_primary_key AS isPrimaryKey,
    created_at AS createdAt,
    updated_at AS updatedAt
  FROM dataset_field
`;

export class DatasetRepository {
  private db = getDb();

  private mapDataset(row: DatasetFieldRow | undefined): DatasetField | undefined {
    if (!row) {
      return undefined;
    }

    return {
      ...row,
      isPrimaryKey: Boolean(row.isPrimaryKey),
    };
  }

  private mapDatasets(rows: DatasetFieldRow[]): DatasetField[] {
    return rows.map(row => this.mapDataset(row)!);
  }

  findAll(): DatasetField[] {
    const rows = this.db.prepare(`${DATASET_SELECT} ORDER BY id DESC`).all() as DatasetFieldRow[];
    return this.mapDatasets(rows);
  }

  findById(id: number): DatasetField | undefined {
    const row = this.db.prepare(`${DATASET_SELECT} WHERE id = ?`).get(id) as DatasetFieldRow | undefined;
    return this.mapDataset(row);
  }

  findByDatasetName(datasetName: string): DatasetField[] {
    const rows = this.db.prepare(`${DATASET_SELECT} WHERE dataset_name = ?`).all(datasetName) as DatasetFieldRow[];
    return this.mapDatasets(rows);
  }

  findByOwner(owner: string): DatasetField[] {
    const rows = this.db.prepare(`${DATASET_SELECT} WHERE owner = ?`).all(owner) as DatasetFieldRow[];
    return this.mapDatasets(rows);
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

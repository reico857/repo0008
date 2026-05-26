import { BaseRepository } from '../db/base-repository';
import { prepare, runAll, buildColumnSetters } from '../db/repo-helpers';
import { mapDatasetField } from '../db/row-mapper';
import { DatasetField } from '../types';
import { DatasetFieldRow } from '../types/db-rows';

const COLUMN_MAP = {
  datasetName: 'dataset_name',
  fieldName: 'field_name',
  fieldType: 'field_type',
  description: 'description',
  owner: 'owner',
  isPrimaryKey: 'is_primary_key',
} as const;

export class DatasetRepository extends BaseRepository<DatasetFieldRow, DatasetField> {
  protected tableName = 'dataset_field';
  protected mapRow = mapDatasetField;

  listAll(): DatasetField[] {
    return this.findAll();
  }

  getById(id: number): DatasetField | undefined {
    return this.findById(id);
  }

  findByDatasetName(datasetName: string): DatasetField[] {
    const rows = runAll<DatasetFieldRow>(
      prepare('SELECT * FROM dataset_field WHERE dataset_name = ?'),
      datasetName
    );
    return rows.map(mapDatasetField);
  }

  findByOwner(owner: string): DatasetField[] {
    const rows = runAll<DatasetFieldRow>(
      prepare('SELECT * FROM dataset_field WHERE owner = ?'),
      owner
    );
    return rows.map(mapDatasetField);
  }

  create(data: Omit<DatasetField, 'id' | 'createdAt' | 'updatedAt'>): DatasetField {
    const result = prepare(
      'INSERT INTO dataset_field (dataset_name, field_name, field_type, description, owner, is_primary_key) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(data.datasetName, data.fieldName, data.fieldType, data.description, data.owner, data.isPrimaryKey ? 1 : 0);
    return this.getById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Omit<DatasetField, 'id' | 'createdAt' | 'updatedAt'>>): DatasetField | undefined {
    const mapped: Record<string, unknown> = { ...data };
    if (data.isPrimaryKey !== undefined) {
      mapped.isPrimaryKey = data.isPrimaryKey ? 1 : 0;
    }
    const { sql, values } = buildColumnSetters(COLUMN_MAP as Record<string, string>, mapped);
    if (!sql) return this.getById(id);
    prepare(`UPDATE dataset_field SET ${sql}, updated_at = datetime('now') WHERE id = ?`).run(...values, id);
    return this.getById(id);
  }

  remove(id: number): boolean {
    return this.deleteById(id);
  }
}
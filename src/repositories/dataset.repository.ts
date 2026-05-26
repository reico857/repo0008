import { BaseRepository } from './base.repository';
import { DatasetField } from '../types';
import { mapToCamelCase } from '../utils/mapper';

export class DatasetRepository extends BaseRepository<DatasetField> {
  protected tableName = 'dataset_field';

  findByDatasetName(datasetName: string): DatasetField[] {
    const rows = this.db.prepare('SELECT * FROM dataset_field WHERE dataset_name = ?').all(datasetName);
    return mapToCamelCase<DatasetField[]>(rows);
  }

  findByOwner(owner: string): DatasetField[] {
    const rows = this.db.prepare('SELECT * FROM dataset_field WHERE owner = ?').all(owner);
    return mapToCamelCase<DatasetField[]>(rows);
  }

  create(data: Omit<DatasetField, 'id' | 'createdAt' | 'updatedAt'>): DatasetField {
    const stmt = this.db.prepare(
      'INSERT INTO dataset_field (dataset_name, field_name, field_type, description, owner, is_primary_key) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const result = stmt.run(data.datasetName, data.fieldName, data.fieldType, data.description, data.owner, data.isPrimaryKey ? 1 : 0);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Omit<DatasetField, 'id' | 'createdAt' | 'updatedAt'>>): DatasetField | undefined {
    return this.buildUpdateQuery(id, data);
  }
}

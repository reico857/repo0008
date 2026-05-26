import { BaseRepository } from './base.repository';
import { DatasetField } from '../types';
import { DatasetFieldRecord } from '../types/db';

export class DatasetRepository extends BaseRepository<DatasetField, DatasetFieldRecord> {
  constructor() {
    super('dataset_field', {
      id: 'id',
      datasetName: 'dataset_name',
      fieldName: 'field_name',
      fieldType: 'field_type',
      description: 'description',
      owner: 'owner',
      isPrimaryKey: 'is_primary_key',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }, {
      booleanFields: ['isPrimaryKey'],
    });
  }

  findByDatasetName(datasetName: string): DatasetField[] {
    return this.findBy('datasetName', datasetName);
  }

  findByOwner(owner: string): DatasetField[] {
    return this.findBy('owner', owner);
  }
}

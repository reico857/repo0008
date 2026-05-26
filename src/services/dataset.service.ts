import { DatasetRepository } from '../repositories/dataset.repository';
import { DatasetField } from '../types';

export class DatasetService {
  private repo = new DatasetRepository();

  listFields(): DatasetField[] {
    return this.repo.findAll();
  }

  getField(id: number): DatasetField | undefined {
    return this.repo.findById(id);
  }

  createField(data: Omit<DatasetField, 'id' | 'createdAt' | 'updatedAt'>): DatasetField {
    return this.repo.create(data);
  }

  updateField(id: number, data: Partial<Omit<DatasetField, 'id' | 'createdAt' | 'updatedAt'>>): DatasetField | undefined {
    return this.repo.update(id, data);
  }

  deleteField(id: number): boolean {
    return this.repo.delete(id);
  }

  getFieldsByDataset(datasetName: string): DatasetField[] {
    return this.repo.findByDatasetName(datasetName);
  }

  getFieldsByOwner(owner: string): DatasetField[] {
    return this.repo.findByOwner(owner);
  }
}

import { ConfirmationRepository } from '../repositories/confirmation.repository';
import { ChangeRepository } from '../repositories/change.repository';
import { OwnerConfirmation } from '../types';
import { logInfo } from '../utils/logger';

export class ConfirmationService {
  private repo = new ConfirmationRepository();
  private changeRepo = new ChangeRepository();

  listConfirmations(): OwnerConfirmation[] {
    return this.repo.findAll();
  }

  getConfirmation(id: number): OwnerConfirmation | undefined {
    return this.repo.findById(id);
  }

  createConfirmation(data: Omit<OwnerConfirmation, 'id' | 'createdAt' | 'confirmedAt'>): OwnerConfirmation {
    return this.repo.create(data);
  }

  updateConfirmation(id: number, data: Partial<Pick<OwnerConfirmation, 'confirmed' | 'comment'>>): OwnerConfirmation | undefined {
    const confirmation = this.repo.findById(id);
    if (!confirmation) return undefined;

    const updated = this.repo.update(id, data);
    if (!updated) return undefined;

    this.syncChangeStatus(updated.changeRequestId);

    return updated;
  }

  deleteConfirmation(id: number): boolean {
    return this.repo.delete(id);
  }

  getConfirmationsByChangeRequest(changeRequestId: number): OwnerConfirmation[] {
    return this.repo.findByChangeRequestId(changeRequestId);
  }

  private syncChangeStatus(changeRequestId: number): void {
    const confirmations = this.repo.findByChangeRequestId(changeRequestId);
    const change = this.changeRepo.findById(changeRequestId);

    if (!change) {
      return;
    }

    const allConfirmed = confirmations.length > 0 && confirmations.every(c => c.confirmed);

    if (allConfirmed && change.status === 'reviewing') {
      this.changeRepo.update(changeRequestId, { status: 'confirmed' });
      logInfo('All owners confirmed', { changeRequestId });
      return;
    }

    if (!allConfirmed && change.status === 'confirmed') {
      this.changeRepo.update(changeRequestId, { status: 'reviewing' });
    }
  }
}

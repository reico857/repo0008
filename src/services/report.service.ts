import { ReportRepository } from '../repositories/report.repository';
import { DashboardReport } from '../types';

export class ReportService {
  private repo = new ReportRepository();

  listReports(): DashboardReport[] {
    return this.repo.listAll();
  }

  getReport(id: number): DashboardReport | undefined {
    return this.repo.getById(id);
  }

  createReport(data: Omit<DashboardReport, 'id' | 'createdAt' | 'updatedAt'>): DashboardReport {
    return this.repo.create(data);
  }

  updateReport(id: number, data: Partial<Omit<DashboardReport, 'id' | 'createdAt' | 'updatedAt'>>): DashboardReport | undefined {
    return this.repo.update(id, data);
  }

  deleteReport(id: number): boolean {
    return this.repo.remove(id);
  }

  getReportsByOwner(owner: string): DashboardReport[] {
    return this.repo.findByOwner(owner);
  }

  getReportsByDomain(domain: string): DashboardReport[] {
    return this.repo.findByDomain(domain);
  }
}
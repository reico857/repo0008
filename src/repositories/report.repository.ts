import { BaseRepository } from './base.repository';
import { DashboardReport } from '../types';
import { mapToCamelCase } from '../utils/mapper';

export class ReportRepository extends BaseRepository<DashboardReport> {
  protected tableName = 'dashboard_report';

  findByOwner(owner: string): DashboardReport[] {
    const rows = this.db.prepare('SELECT * FROM dashboard_report WHERE owner = ?').all(owner);
    return mapToCamelCase<DashboardReport[]>(rows);
  }

  findByDomain(domain: string): DashboardReport[] {
    const rows = this.db.prepare('SELECT * FROM dashboard_report WHERE business_domain = ?').all(domain);
    return mapToCamelCase<DashboardReport[]>(rows);
  }

  create(data: Omit<DashboardReport, 'id' | 'createdAt' | 'updatedAt'>): DashboardReport {
    const stmt = this.db.prepare(
      'INSERT INTO dashboard_report (name, business_domain, owner, priority, status) VALUES (?, ?, ?, ?, ?)'
    );
    const result = stmt.run(data.name, data.businessDomain, data.owner, data.priority, data.status);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Omit<DashboardReport, 'id' | 'createdAt' | 'updatedAt'>>): DashboardReport | undefined {
    return this.buildUpdateQuery(id, data);
  }
}

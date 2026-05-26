import { BaseRepository } from '../db/base-repository';
import { prepare, runAll, buildColumnSetters } from '../db/repo-helpers';
import { mapDashboardReport } from '../db/row-mapper';
import { DashboardReport } from '../types';
import { DashboardReportRow } from '../types/db-rows';

const COLUMN_MAP = {
  name: 'name',
  businessDomain: 'business_domain',
  owner: 'owner',
  priority: 'priority',
  status: 'status',
} as const;

export class ReportRepository extends BaseRepository<DashboardReportRow, DashboardReport> {
  protected tableName = 'dashboard_report';
  protected mapRow = mapDashboardReport;

  listAll(): DashboardReport[] {
    return this.findAll();
  }

  getById(id: number): DashboardReport | undefined {
    return this.findById(id);
  }

  findByOwner(owner: string): DashboardReport[] {
    const rows = runAll<DashboardReportRow>(
      prepare('SELECT * FROM dashboard_report WHERE owner = ?'),
      owner
    );
    return rows.map(mapDashboardReport);
  }

  findByDomain(domain: string): DashboardReport[] {
    const rows = runAll<DashboardReportRow>(
      prepare('SELECT * FROM dashboard_report WHERE business_domain = ?'),
      domain
    );
    return rows.map(mapDashboardReport);
  }

  create(data: Omit<DashboardReport, 'id' | 'createdAt' | 'updatedAt'>): DashboardReport {
    const result = prepare(
      'INSERT INTO dashboard_report (name, business_domain, owner, priority, status) VALUES (?, ?, ?, ?, ?)'
    ).run(data.name, data.businessDomain, data.owner, data.priority, data.status);
    return this.getById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Omit<DashboardReport, 'id' | 'createdAt' | 'updatedAt'>>): DashboardReport | undefined {
    const { sql, values } = buildColumnSetters(COLUMN_MAP as Record<string, string>, data as Record<string, unknown>);
    if (!sql) return this.getById(id);
    prepare(`UPDATE dashboard_report SET ${sql}, updated_at = datetime('now') WHERE id = ?`).run(...values, id);
    return this.getById(id);
  }

  remove(id: number): boolean {
    return this.deleteById(id);
  }
}
import { getDb } from '../db/connection';
import { DashboardReport } from '../types';

type ReportRow = {
  id: number;
  name: string;
  businessDomain: string;
  owner: string;
  priority: 'core' | 'internal' | 'test';
  status: 'active' | 'archived' | 'draft';
  createdAt: string;
  updatedAt: string;
};

const REPORT_SELECT = `
  SELECT
    id,
    name,
    business_domain AS businessDomain,
    owner,
    priority,
    status,
    created_at AS createdAt,
    updated_at AS updatedAt
  FROM dashboard_report
`;

export class ReportRepository {
  private db = getDb();

  private mapReport(row: ReportRow | undefined): DashboardReport | undefined {
    if (!row) {
      return undefined;
    }

    return row;
  }

  private mapReports(rows: ReportRow[]): DashboardReport[] {
    return rows.map(row => this.mapReport(row)!);
  }

  findAll(): DashboardReport[] {
    const rows = this.db.prepare(`${REPORT_SELECT} ORDER BY id DESC`).all() as ReportRow[];
    return this.mapReports(rows);
  }

  findById(id: number): DashboardReport | undefined {
    const row = this.db.prepare(`${REPORT_SELECT} WHERE id = ?`).get(id) as ReportRow | undefined;
    return this.mapReport(row);
  }

  findByOwner(owner: string): DashboardReport[] {
    const rows = this.db.prepare(`${REPORT_SELECT} WHERE owner = ?`).all(owner) as ReportRow[];
    return this.mapReports(rows);
  }

  findByDomain(domain: string): DashboardReport[] {
    const rows = this.db.prepare(`${REPORT_SELECT} WHERE business_domain = ?`).all(domain) as ReportRow[];
    return this.mapReports(rows);
  }

  create(data: Omit<DashboardReport, 'id' | 'createdAt' | 'updatedAt'>): DashboardReport {
    const stmt = this.db.prepare(
      'INSERT INTO dashboard_report (name, business_domain, owner, priority, status) VALUES (?, ?, ?, ?, ?)'
    );
    const result = stmt.run(data.name, data.businessDomain, data.owner, data.priority, data.status);
    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, data: Partial<Omit<DashboardReport, 'id' | 'createdAt' | 'updatedAt'>>): DashboardReport | undefined {
    const sets: string[] = [];
    const values: unknown[] = [];
    if (data.name !== undefined) { sets.push('name = ?'); values.push(data.name); }
    if (data.businessDomain !== undefined) { sets.push('business_domain = ?'); values.push(data.businessDomain); }
    if (data.owner !== undefined) { sets.push('owner = ?'); values.push(data.owner); }
    if (data.priority !== undefined) { sets.push('priority = ?'); values.push(data.priority); }
    if (data.status !== undefined) { sets.push('status = ?'); values.push(data.status); }
    if (sets.length === 0) return this.findById(id);
    sets.push("updated_at = datetime('now')");
    values.push(id);
    this.db.prepare(`UPDATE dashboard_report SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM dashboard_report WHERE id = ?').run(id);
    return result.changes > 0;
  }
}

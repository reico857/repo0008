import { getDb } from '../db/connection';
import { DashboardReport } from '../types';
import { DashboardReportRecord } from '../types/record';
import { Mappers } from './base.repository';

export class ReportRepository {
  private db = getDb();
  private tableName = 'dashboard_report';

  private mapToDomain(record: DashboardReportRecord): DashboardReport {
    return Mappers.DashboardReport.toDomain(record);
  }

  findAll(): DashboardReport[] {
    const rows = this.db.prepare(`SELECT * FROM ${this.tableName} ORDER BY id DESC`).all() as DashboardReportRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  findById(id: number): DashboardReport | undefined {
    const row = this.db.prepare(`SELECT * FROM ${this.tableName} WHERE id = ?`).get(id) as DashboardReportRecord | undefined;
    return row ? this.mapToDomain(row) : undefined;
  }

  findByOwner(owner: string): DashboardReport[] {
    const rows = this.db.prepare(`SELECT * FROM ${this.tableName} WHERE owner = ?`).all(owner) as DashboardReportRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  findByDomain(domain: string): DashboardReport[] {
    const rows = this.db.prepare(`SELECT * FROM ${this.tableName} WHERE business_domain = ?`).all(domain) as DashboardReportRecord[];
    return rows.map(r => this.mapToDomain(r));
  }

  create(data: Omit<DashboardReport, 'id' | 'createdAt' | 'updatedAt'>): DashboardReport {
    const stmt = this.db.prepare(
      `INSERT INTO ${this.tableName} (name, business_domain, owner, priority, status) VALUES (?, ?, ?, ?, ?)`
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

    this.db.prepare(`UPDATE ${this.tableName} SET ${sets.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare(`DELETE FROM ${this.tableName} WHERE id = ?`).run(id);
    return result.changes > 0;
  }
}